// Ordem 2: o sistema na mesa (T.sysx). Testes de dado de atributo + dado de perícia contra a DT (10 por padrão, 7 para acertar ataques), PV e PD,
// combate em três fases (geral, à distância, corpo a corpo), lesões e traumas, dado de pavor e relações.
// Os textos das regras aqui são resumos com palavras nossas: as regras completas estão nos playtests da Jambô.
import { drawFig } from './arte.js';
import * as O from './rules.js';
import * as P from './poderes.js';
import { dieSvg } from './dados.js';
import { installMec } from './mec.js';
import { installPoderes } from './poderes-tela.js';
import { installCompendio } from './compendio-tela.js';
import { installCriatura } from './criatura.js';
import { dadoFase, faseDe } from './criatura-dados.js';

export function installOp2(T) {
  const { h, api, S, ic, btn, me, fill } = T;
  const hooks = { id: 'op2', surprise: 'atordoado' };
  const gm = () => T.isGm();
  const setOf = () => (O.SETTINGS[T.state().o2set] ? T.state().o2set : 'mod');
  const whoOf = (inf, c) => inf?.name || c?.d.name || me.name;
  const mod = () => (S.o2 ||= { steps: 0, extra: [], dt: O.DT, long: false, cover: false, pw: [], pv: '' });
  const resetMod = () => {
    const m = mod();
    m.steps = 0;
    m.extra = [];
    m.pw = [];
    m.pv = '';
    m.long = false;
    m.cover = false;
  };
  const dieSel = (cur, set, opts = [4, 6, 8, 10, 12], title = '') =>
    h('select', { class: 'rt-sel o2-die', title, onchange: (e) => set(+e.target.value) }, opts.map((v) => h('option', { value: v, selected: +cur === v }, v ? 'd' + v : '—')));
  const note = (s) => h('p', 'muted', s);

  // ------------------------------------------------------------ token
  hooks.info = (t, base) => {
    if (t.cid) {
      const c = T.charById(t.cid);
      if (!c) return { ...base, name: '(sem ficha)', color: '#666', conds: [], pv: 0, pvMax: 1, pm: 0, pmMax: 0, npc: true, at: {}, down: false, desl: 6, rd: 0 };
      const d = c.d;
      return { ...base, side: t.side || 'a', name: d.name || T.userName(c.uid), color: api.user(c.uid)?.color || '#5b7bf0', conds: d.conds, pv: d.pv, pvMax: d.pvMax, pm: d.pd, pmMax: d.pdMax, pd: d.pd, pdMax: d.pdMax, npc: false, char: c, at: O.atNow(d), rd: 0, arm: d.arm, down: d.pv <= 0, desl: 6 };
    }
    const n = t.npc || {};
    return { ...base, name: n.n || 'Criatura', color: base.side === 'a' ? '#3c9d6b' : base.side === 'n' ? '#6b7280' : '#b8423f', conds: t.cond || [], pv: n.pv ?? 0, pvMax: n.pvMax || 1, pm: n.pd ?? 0, pmMax: n.pdMax || 0, pd: n.pd ?? 0, pdMax: n.pdMax || 0, npc: true, at: n.at ? O.atNow({ at: n.at, conds: t.cond }) : {}, sk: n.sk || {}, rd: n.rd || 0, down: (n.pv ?? 0) <= 0, desl: 6, mon: n };
  };
  hooks.condList = () => O.CONDS;
  hooks.topBars = (c) => [['pv', 'PV', c.d.pv, c.d.pvMax], ['pm', 'PD', c.d.pd, c.d.pdMax]];
  const keyOf = (k) => (k === 'pm' ? 'pd' : k);
  hooks.setVital = (inf, key, val) => {
    key = keyOf(key);
    if (inf.char) {
      const cur = T.charById(inf.char.id)?.d || inf.char.d;
      const d = { ...cur, [key]: O.clamp(val, 0, cur[key + 'Max']) };
      T.putChar(inf.char, d);
    } else T.putTok(inf.tok, { npc: { ...inf.tok.npc, [key]: O.clamp(val, 0, inf.tok.npc[key + 'Max'] ?? 9999) } });
  };
  hooks.afterDamage = (inf, dmg, emo) => {
    const after = (emo ? inf.pd : inf.pv) - dmg;
    if (after > 0) return;
    if (inf.char) T.note(emo ? `${inf.name} chegou a 0 PD: teste de trauma (Emoção + Disciplina).` : `${inf.name} chegou a 0 PV: teste de lesão (Físico + Vigor).`, 'sys');
    else if (!emo) T.note(`${inf.name} caiu!`, 'sys');
  };
  // tira o dano do alvo e devolve quanto ele perdeu
  hooks.hurt = (tgt, n, emo, armor = false) => {
    const inf = T.info(api.get(tgt));
    let dmg = emo ? O.pdLoss({ conds: inf.conds }, n) : n;
    if (armor && inf.char && inf.char.d.arm > 0) {
      dmg = Math.max(0, dmg - 10);
      T.putChar(inf.char, { ...T.charById(inf.char.id).d, arm: inf.char.d.arm - 1 });
    }
    const fresh = T.info(api.get(tgt));
    hooks.setVital(fresh, emo ? 'pd' : 'pv', (emo ? fresh.pd : fresh.pv) - dmg);
    hooks.afterDamage(fresh, dmg, emo);
    return dmg;
  };
  hooks.applyDamage = (entry, { armor = false } = {}) => {
    if (!T.info(api.get(entry.d.tgt))) return api.toast('Esse alvo não está mais no mapa');
    const dmg = hooks.hurt(entry.d.tgt, entry.d.final, !!entry.d.emo, armor);
    const patch = { ...entry.d, ap: 1, apv: dmg };
    if (!entry.secret) api.put({ ...entry, d: patch });
    else entry.d = patch;
  };
  hooks.turnWarn = (inf) => {
    const w = [];
    if (inf.conds.includes('moribundo')) w.push('Moribundo: teste de lesão no fim da rodada');
    return w;
  };
  hooks.npcInit = () => 0;
  hooks.rollInit = () => {};

  // ------------------------------------------------------------ combate em fases (sem iniciativa)
  const combat = () => T.state().combat || { on: false };
  hooks.startCombat = () => {
    T.putState({ combat: { on: true, round: 1, phase: 0, order: [], turn: 0, ts: Date.now() } });
    T.note('Combate! Rodada 1 · Fase geral. Quem vai fazer algo que não seja atacar age agora.', 'sys');
  };
  hooks.nextTurn = () => {
    const c = combat();
    let phase = (c.phase || 0) + 1, round = c.round || 1;
    if (phase > 2) {
      phase = 0;
      round++;
      // efeitos que duram uma rodada
      for (const inf of T.infosAll()) {
        const keep = inf.conds.filter((x) => !['defendendo', 'atordoado'].includes(x));
        if (keep.length !== inf.conds.length) T.setConds(inf, keep);
      }
      const dying = T.infosAll().filter((i) => i.char && i.conds.includes('moribundo'));
      const burn = T.infosAll().filter((i) => i.conds.includes('fustigado'));
      if (burn.length) T.note(`Fim da rodada: ${burn.map((i) => i.name).join(', ')} sofre${burn.length > 1 ? 'm' : ''} dano de fustigado (d6: ${burn.map(() => O.die(6)).join(', ')}, ou o que o efeito disser).`, 'sys');
      const mad = T.infosAll().filter((i) => i.conds.includes('confuso'));
      if (mad.length) T.note(`Início da rodada, confuso: ${mad.map((i) => { const n = O.die(6); return `${i.name} tirou ${n}, ${O.CONFUSO[n - 1]}`; }).join('; ')}.`, 'sys');
      if (dying.length) T.note(`Fim da rodada: ${dying.map((i) => i.name).join(', ')} faz${dying.length > 1 ? 'em' : ''} teste de lesão (moribundo).`, 'sys');
    }
    T.putState({ combat: { ...c, round, phase } });
    T.note(`Rodada ${round} · ${O.PHASES[phase][1]}: ${O.PHASES[phase][2]}`, 'sys');
  };
  hooks.renderInit = () => {
    const c = combat();
    const kids = [];
    if (!c.on) {
      kids.push(h('span', 'rt-init-t', ic('swords'), 'Fora de combate'));
      if (gm()) kids.push(btn('rt-btn primary', 'swords', 'Iniciar combate', hooks.startCombat, 'Ordem 2 não tem iniciativa: cada rodada tem fase geral, ataques à distância e corpo a corpo'));
      return kids;
    }
    kids.push(h('span', 'rt-init-t on', ic('swords'), `Rodada ${c.round}`));
    kids.push(h('div', 'o2-phases', O.PHASES.map(([id, n, x], i) => h('span', { class: 'o2-ph' + (i === c.phase ? ' cur' : i < c.phase ? ' done' : ''), title: x }, h('b', null, i + 1), n))));
    if (gm()) kids.push(h('div', 'rt-init-act', btn('rt-btn primary', 'skip-forward', c.phase >= 2 ? 'Próxima rodada' : 'Próxima fase', hooks.nextTurn), btn('rt-btn ghost danger', 'x', 'Encerrar combate', T.endCombat, 'Encerrar o combate')));
    return kids;
  };

  // ------------------------------------------------------------ testes
  // um teste pronto para o registro: {t:'o2', r: resultado, …}
  // key: a perícia (para saber quais poderes valem); exa: teste da ação examinar; fogo: ataque com arma de fogo
  function test({ label, sub, at, sk, inf, c, kind = 'test', dt, extra = {}, keepMods = false, key = '', attr = '', exa = false, fogo = false, rg = '', critMin = 6 }) {
    const m = mod();
    const d0 = c ? T.charById(c.id)?.d || c.d : null;
    const tg = { at: attr || (key ? O.skillAt(key) : ''), key: key ? O.canonKey('mod', key) : '', kind, exa, fogo };
    const conds = d0 ? O.condsOf(d0) : inf?.conds || [];
    const cs = O.condSteps(conds, { key: tg.key, kind, rg });
    let pav = extra.pavor ?? (d0 ? d0.pavor : 0);
    let pvCost = 0;
    const pvNotes = [];
    const pvDice = [];
    // pavor: 1 PD baixa um passo; 5 PD transformam em dado bônus, só neste teste
    if (pav && m.pv && d0) {
      const cost = O.pdLoss(d0, m.pv === 'abr' ? 5 : 1);
      if (d0.pd < cost) pvNotes.push('Pavor: faltou PD');
      else if (m.pv === 'abr' && m.extra.length + (extra.dice || []).length >= 2) pvNotes.push('Pavor: não coube mais um dado');
      else {
        pvCost = cost;
        if (m.pv === 'abr') { pvDice.push(pav); pvNotes.push(`Abraça o pavor: +d${pav} (−${cost} PD)`); pav = 0; } else { pvNotes.push(`Controla o pavor: d${pav} vira d${O.stepDie(pav, -1)} (−${cost} PD)`); pav = O.stepDie(pav, -1); }
      }
    }
    const pw = P.powersFor(d0 ? { ...d0, pd: d0.pd - pvCost } : null, tg, m.pw, Math.max(0, 2 - m.extra.length - (extra.dice || []).length - pvDice.length));
    if (pw.pd) pw.pd = O.pdLoss(d0, pw.pd);
    const parts = [m.steps, extra.steps || 0, pw.steps, cs.n];
    const steps = Math.min(O.MAX_UP, parts.filter((x) => x > 0).reduce((x, y) => x + y, 0)) + parts.filter((x) => x < 0).reduce((x, y) => x + y, 0);
    const r = O.rollTest({ at, sk, extra: [...m.extra, ...(extra.dice || []), ...pvDice, ...pw.dice], steps, mod: pw.mod, pavor: pav, dt: dt ?? (O.int(m.dt) || O.DT), critMin });
    pw.notes.unshift(...cs.why, ...pvNotes);
    const calm = !!d0 && r.pavor === 1;
    if (calm) pw.notes.push('O pavor rolou 1: o medo passa.');
    const d = { t: 'o2', kind, who: whoOf(inf, c), tok: inf?.id, ...(c ? { cid: c.id } : {}), label, sub, r, total: r.total, ...(r.ok != null ? { ok: r.ok } : {}), crit: r.crit === 'crit' ? 'crit' : r.crit === 'fumble' ? 'fumble' : '' };
    if (pw.notes.length) d.pwn = pw.notes;
    if (d0) {
      const imp = r.ok === false && P.hasPw(d0, 'impeto');
      if (imp) d.imp = 1;
      if (pw.pd || pw.heal || imp || pvCost || calm) T.putChar(c, { ...d0, ...(calm ? { pavor: 0 } : {}), pd: O.clamp(d0.pd - pvCost - pw.pd + pw.heal, 0, d0.pdMax), hab: imp ? hooks.fillImpeto(d0.hab, 1) : d0.hab });
    }
    if (!keepMods) resetMod();
    return d;
  }
  hooks.test = test;
  const charTest = (c, key, inf, dt, label) => {
    const at = O.skillAt(key);
    const d = test({ label: label || O.skillName(key), sub: `${O.AT_BY[at].n} d${O.atDie(c.d, at)} + ${O.skillName(key)} d${O.skDie(c.d, key)}`, at: O.atDie(c.d, at), sk: O.skDie(c.d, key), inf, c, dt, key });
    return d;
  };
  hooks.testSkill = (c, key, inf, dt) => {
    const d = charTest(c, key, inf, dt);
    T.log(d, S.secret);
    T.renderDock();
    return d;
  };
  hooks.testAttr = (inf, attr, c) => {
    const ch = c || inf?.char;
    const at = ch ? O.atDie(ch.d, attr) : inf?.at?.[attr] || 6;
    const d = test({ label: 'Teste de ' + O.AT_BY[attr].n, sub: `${O.AT_BY[attr].n} d${at} + d4`, at, sk: 4, inf, c: ch, attr, ...(ch ? {} : { extra: faseX(inf) }) });
    const rec = T.log(d, S.secret);
    T.renderDock();
    return rec;
  };
  // criatura com fases: o dado extra da fase atual entra em todo teste dela (contando o limite de dois dados extras)
  const faseX = (inf, dice = []) => ({ pavor: 0, dice: [...dadoFase(inf?.mon), ...dice].slice(0, Math.max(0, 2 - mod().extra.length)) });
  const faseNote = (inf) => (dadoFase(inf?.mon).length ? [`${faseDe(inf.mon).n}: +d${dadoFase(inf.mon)[0]}`] : []);
  const npcTest = (inf, key, { label = '', vs = '' } = {}) => {
    const at = O.skillAt(key);
    const n = inf.mon || {};
    const d = test({ label: label || O.skillName(key), sub: `${O.AT_BY[at].s} d${inf.at?.[at] || 6} + ${label ? O.skillName(key) + ' ' : ''}d${O.skDie(n, key)}`, at: inf.at?.[at] || 6, sk: O.skDie(n, key), inf, key, extra: faseX(inf), ...(vs ? { dt: 0 } : {}) });
    d.notes = [...faseNote(inf), ...(vs ? [vs] : [])];
    const rec = T.log(d, S.secret);
    T.renderDock();
    return rec;
  };
  // ações de combate que são testes opostos: o app rola e diz contra o que o outro lado testa
  const MOVES = [
    ['def-acrobacia', 'Defender-se (Acrobacia + d6)', 'acrobacia', 'Defender-se', 'oposto ao ataque: se vencer, não sofre dano', [6]],
    ['def-luta', 'Defender-se de corpo a corpo (Luta + d6)', 'luta', 'Defender-se', 'oposto ao ataque corpo a corpo: se vencer, não sofre dano', [6]],
    ['fintar', 'Fintar (Enganação)', 'enganacao', 'Fintar', 'oposto à Intuição do alvo: se vencer, dois passos a mais no próximo ataque contra ele'],
    ['atr-enganacao', 'Atrapalhar: distrair (Enganação)', 'enganacao', 'Atrapalhar', 'oposto à Percepção do alvo: se vencer, ele tem um passo a menos em tudo até o fim da rodada'],
    ['atr-intimidar', 'Atrapalhar: assustar (Intimidar)', 'intimidar', 'Atrapalhar', 'oposto à Percepção do alvo: se vencer, ele tem um passo a menos em tudo até o fim da rodada'],
    ['atr-pontaria', 'Atrapalhar: atirar algo (Pontaria)', 'pontaria', 'Atrapalhar', 'oposto à Percepção do alvo: se vencer, ele tem um passo a menos em tudo até o fim da rodada'],
    ['agarrar', 'Manobra: agarrar', 'luta', 'Agarrar', 'oposto à Acrobacia ou Luta do alvo: se vencer, ele fica agarrado'],
    ['derrubar', 'Manobra: derrubar', 'luta', 'Derrubar', 'oposto à Acrobacia ou Luta do alvo: se vencer, ele cai; por 5 ou mais, sofre a sua RB'],
    ['desarmar', 'Manobra: desarmar', 'luta', 'Desarmar', 'oposto à Acrobacia ou Luta do alvo: se vencer, ele solta o item; por 5 ou mais, você pega ou arremessa'],
    ['empurrar', 'Manobra: empurrar', 'luta', 'Empurrar', 'oposto à Acrobacia ou Luta do alvo: se vencer, ele recua; por 5 ou mais, também cai'],
    ['quebrar', 'Manobra: quebrar', 'luta', 'Quebrar', 'oposto à Acrobacia ou Luta do alvo: se vencer, o dano vai no objeto'],
    ['soltar', 'Soltar-se', 'luta', 'Soltar-se', 'oposto à manobra de quem segura: se vencer, você se solta'],
  ];
  const moveRoll = (src, id) => {
    const [, , key, label, vs, dice = []] = MOVES.find((x) => x[0] === id);
    const at = O.skillAt(key);
    const man = !/^(def|fintar|atr)/.test(id);
    const a = src.char ? O.atDie(src.char.d, at) : src.at?.[at] || 6;
    const k = src.char ? O.skDie(src.char.d, key) : O.skDie(src, key);
    const d = test({ label, sub: `${O.AT_BY[at].n} d${a} + ${O.skillName(key)} d${k}`, at: a, sk: k, inf: src.id ? src : null, c: src.char, key, dt: 0, kind: man ? 'atk' : 'test', rg: man ? 'cac' : '', extra: src.char ? { dice } : faseX(src, dice) });
    d.kind = 'man';
    d.notes = [...(src.char ? [] : faseNote(src)), vs];
    T.log(d, S.secret);
    T.renderDock();
  };
  // teste de lesão (Físico + Vigor) e de trauma (Emoção + Disciplina): DT 7, +3 por teste já feito na cena
  hooks.lesao = (c, inf, which = 'les') => {
    const d0 = T.charById(c.id).d;
    const isL = which === 'les';
    const n = isL ? d0.les : d0.tra;
    const dt = 7 + 3 * n;
    const at = isL ? 'fis' : 'emo';
    const key = isL ? 'vigor' : 'disciplina';
    const d = test({ label: isL ? 'Teste de lesão' : 'Teste de trauma', sub: `${O.AT_BY[at].n} d${O.atDie(d0, at)} + ${O.skillName(key)} d${O.skDie(d0, key)}`, at: O.atDie(d0, at), sk: O.skDie(d0, key), inf, c, dt, kind: which, key });
    resolveLes(d, d0);
    const now = T.charById(c.id).d;
    T.putChar(c, { ...now, ...lesPatch(d.r, null, now, isL, d.tbl0), [isL ? 'les' : 'tra']: n + 1 });
    T.log(d);
    T.renderDock();
  };
  // o efeito escrito no cartão; se o resultado mudar depois (um poder trocou um dado), refaz com o mesmo d20 da tabela
  function resolveLes(d, d0) {
    const isL = d.kind === 'les';
    const bonus = O.PATAMARES.find((p) => p[0] === d0.pat)?.[2] || 0;
    const table = (tbl, res) => {
      const roll = d.tbl0 ?? O.die(20);
      d.tbl0 = roll;
      d.tbl = { roll, bonus, text: O.tableOf(tbl, roll + bonus) };
      d.res = res;
    };
    delete d.tbl;
    if (isL) {
      if (d.r.crit === 'crit') d.res = 'Sucesso crítico: recupera 1 PV e sai de inconsciente/moribundo.';
      else if (d.r.crit === 'fumble') d.res = 'Falha crítica: morte.';
      else if (d.r.ok) d.res = 'Passou: fica inconsciente e moribundo.';
      else table(O.LESOES, 'Falhou: sofre uma lesão.');
    } else if (d.r.ok) d.res = 'Passou: nenhum efeito.';
    else table(O.TRAUMAS, 'Falhou: sofre um trauma.');
  }
  // o que o teste de lesão muda na ficha (was: o resultado anterior, quando um dado foi trocado)
  function lesPatch(r, was, d0, isL, tbl0 = 0) {
    if (!isL) return {};
    const tot = O.int(tbl0) + (O.PATAMARES.find((p) => p[0] === d0.pat)?.[2] || 0);
    // o que cada resultado faz: PV recuperado e as condições que ficam
    const fx = (x) => {
      if (!x || x.crit === 'fumble') return { pv: 0 };
      if (x.crit === 'crit') return { pv: 1, off: ['inconsciente', 'moribundo'] };
      if (x.ok) return { pv: 0, on: true, off: ['inconsciente', 'moribundo'] };
      if (tot >= 20 || (tot > 4 && tot <= 10)) return { pv: 1, off: ['inconsciente', 'moribundo'] };
      return { pv: 0, off: tot > 10 ? ['moribundo'] : [] };
    };
    const now = fx(r), old = fx(was);
    const off = new Set([...(now.off || []), ...(old.on ? ['inconsciente', 'moribundo'] : [])]);
    const conds = d0.conds.filter((x) => !off.has(x));
    return { pv: O.clamp(d0.pv + now.pv - old.pv, 0, d0.pvMax), conds: now.on ? [...conds, 'inconsciente', 'moribundo'] : conds };
  }
  Object.assign(hooks, { resolveLes, lesPatch });
  // ataque: Físico + Luta ou Pontaria contra DT 7 (+3 longo, +3 cobertura leve); condições do alvo em targetMods
  hooks.attack = (src, w, target) => {
    const m = mod();
    const ranged = w.rg === 'dist';
    const key = ranged ? 'pontaria' : 'luta';
    let dt = O.DT_ATK;
    const notes = [];
    let steps = 0;
    const dice = [];
    const ab = w.ab || [];
    if (ranged && w.mu === 0) return api.toast(`${w.n}: sem munição. Recarregue na ficha`);
    if (ranged && m.long) { dt += 3; notes.push('alcance longo: DT +3'); }
    const tm = O.targetMods([...(target?.conds || []), ...(m.cover ? ['cobertura'] : [])], ranged);
    if (tm.block) return api.toast(`${target.name} está com cobertura total: não pode ser atacado`);
    dt += tm.dt;
    dice.push(...tm.dice);
    notes.push(...tm.notes);
    if (ab.includes('desbalanceada')) { steps--; notes.push('desbalanceada: −1 passo'); }
    if (w.ns) { steps -= 2; notes.push('não sabe usar esta arma: −2 passos'); }
    const srcC = src.char ? src.char.d.conds : src.conds || [];
    if (srcC.includes('agarrado') && w.w && !ab.includes('pequena')) notes.push('agarrado: só dá para atacar desarmado ou com arma pequena');
    const aim = srcC.includes('mirando') && ranged;
    if (aim) { dice.push(6); notes.push('mirando: +d6'); }
    let at, sk;
    if (src.char) { at = O.atDie(src.char.d, 'fis'); sk = O.skDie(src.char.d, key); }
    else { at = w.a ? O.stepDie(w.a, -O.atDrop(srcC, 'fis')) : src.at?.fis || 6; sk = w.s || src.sk?.[key] || 6; }
    const up = tm.steps + steps;
    const d = test({ label: w.n, sub: `${ranged ? 'À distância' : 'Corpo a corpo'} · Físico d${at} + ${ranged ? 'Pontaria' : 'Luta'} d${sk}`, at, sk, inf: src.id ? src : null, c: src.char, dt, kind: 'atk', key, rg: ranged ? 'dist' : 'cac', critMin: ab.includes('certeira') ? 5 : 6, fogo: ranged && !!w.fg, extra: { steps: up, ...(src.char ? { dice: dice.slice(0, Math.max(0, 2 - m.extra.length)) } : faseX(src, dice)) } });
    if (!src.char) notes.push(...faseNote(src));
    if (aim) {
      if (src.char) { const c0 = T.charById(src.char.id); T.putChar(c0, { ...c0.d, conds: c0.d.conds.filter((x) => x !== 'mirando') }); } else T.setConds(src, srcC.filter((x) => x !== 'mirando'));
    }
    // munição contada na ficha: um disparo gasta uma
    if (src.char && ranged && w.mu > 0) {
      const c0 = T.charById(src.char.id);
      const i = c0.d.inv.findIndex((x) => x.n === w.n && x.w && x.mu === w.mu);
      if (i >= 0) { T.putChar(c0, { ...c0.d, inv: c0.d.inv.map((x, j) => (j === i ? { ...x, mu: x.mu - 1 } : x)) }); notes.push(`munição: ${w.mu - 1}`); }
    }
    d.notes = notes;
    const pb = w.fg && P.hasPw(src.char?.d, 'parabellum') ? 2 : 0;
    if (pb) notes.push('Para Bellum: +2 de dano');
    d.mod = O.int(w.m) + pb;
    if (ab.includes('cruel')) d.cru = O.die(6);
    if (w.tp) d.tp = w.tp;
    if (target) {
      const free = !!w.tp && !(w.fg && ranged) && (target.mon?.rdx || []).includes(w.tp);
      const rd = free ? 0 : Math.max(0, (target.rd || 0) - (ab.includes('pungente') ? 5 : 0));
      if (free && target.rd) notes.push('a RD não vale contra este tipo de dano');
      else if (ab.includes('pungente') && target.rd) notes.push('pungente: ignora 5 da RD');
      d.tg0 = { id: target.id, name: target.name, rd };
    }
    resolveAtk(d);
    const rec = T.log(d, S.secret);
    T.renderDock();
    return rec;
  };

  // dano e alvo de um ataque, a partir do resultado
  function resolveAtk(d) {
    for (const k of ['dmg', 'tgt', 'tgtName', 'rd', 'final']) delete d[k];
    if (!d.r.ok) return;
    d.dmg = O.damageOf(d.r, d.mod) + (d.r.crit === 'crit' ? O.int(d.cru) : 0);
    if (d.tg0) Object.assign(d, { tgt: d.tg0.id, tgtName: d.tg0.name, rd: d.tg0.rd, final: Math.max(0, d.dmg - d.tg0.rd) });
  }
  hooks.resolveAtk = resolveAtk;

  // ------------------------------------------------------------ registro
  const DIE_CLS = (dd) => 'o2-d' + (dd.keep ? '' : ' out') + (dd.cancel ? ' cancel' : '');
  hooks.logCard = (rec) => {
    const d = rec.d;
    if (d.t !== 'o2' || !d.r) return hooks.logCriatura(rec) || hooks.logPoder(rec) || hooks.logMec?.(rec) || null;
    const r = d.r;
    const card = h('div', 'rt-roll o2-roll' + (r.crit ? ' ' + r.crit : '') + (r.ok === true ? ' ok' : r.ok === false ? ' bad' : ''));
    card.append(
      h('div', 'o2-rh', h('b', null, d.who), h('span', null, d.label)),
      d.sub && h('div', 'muted o2-sub', d.sub + (r.steps ? ` · ${r.steps > 0 ? '+' : ''}${r.steps} passo${Math.abs(r.steps) > 1 ? 's' : ''}` : '')),
      h('div', 'o2-dice', r.dice.map((dd) => h('span', { class: DIE_CLS(dd), title: dd.cancel ? 'anulado pelo pavor' : dd.keep ? '' : 'menor: fica de fora (só 3 somam)' }, dieSvg(dd.s, dd.v), h('small', null, 'd' + dd.s))),
        r.pavor ? h('span', { class: 'o2-d pavor', title: 'dado de pavor: anula, na soma, os dados menores que ele' }, dieSvg(r.pavorS, r.pavor), h('small', null, 'pavor d' + r.pavorS)) : null,
        r.mod ? h('span', 'o2-total', (r.mod > 0 ? '+' : '−') + Math.abs(r.mod)) : null,
        h('span', 'o2-total', '= ', h('b', null, r.total))),
      h('div', 'o2-res',
        r.crit === 'crit' ? h('span', 'rt-tag ok', 'Sucesso crítico!') : r.crit === 'fumble' ? h('span', 'rt-tag bad', 'Falha crítica!') : null,
        r.dt ? h('span', 'rt-tag ' + (r.ok ? 'ok' : 'bad'), `${r.ok ? 'Passou' : 'Falhou'}${d.i && !T.isGm() ? '' : ` (DT ${r.dt})`}`) : null,
        h('span', 'muted', `RA ${r.ra} · RB ${r.rb}`)),
    );
    for (const n of [...(d.notes || []), ...(d.pwn || [])]) card.append(h('div', 'rt-eff', n));
    if (r.crit === 'fumble' && d.kind !== 'les') card.append(h('div', 'rt-eff', 'Falha crítica: o Mestre escolhe a consequência ou rola d8 na tabela (aba Mestre).'));
    if (d.res) card.append(h('div', 'rt-eff strong', d.res));
    if (d.tbl) card.append(h('div', 'rt-eff', `d20 = ${d.tbl.roll}${d.tbl.bonus ? ` + ${d.tbl.bonus} (patamar)` : ''}: ${d.tbl.text}`));
    if (d.kind === 'atk' && r.ok) {
      card.append(h('div', 'rt-eff strong', `Dano: ${d.dmg} (RA ${r.ra}${r.crit === 'crit' ? ` + ${r.second} do crítico${d.cru ? ` + ${d.cru} da arma cruel` : ''}` : ''}${d.mod ? ` ${d.mod > 0 ? '+' : '−'} ${Math.abs(d.mod)} da arma` : ''})${d.tp ? ` de ${O.DMG_TYPES.find((x) => x[0] === d.tp)?.[1].toLowerCase()}` : ''}${d.rd ? ` − RD ${d.rd} = ${d.final}` : ''}`));
      const tgt = d.tgt ? api.get(d.tgt) : null;
      if (d.ap) card.append(h('div', 'rt-eff', `Aplicado: ${d.apv ?? d.final} em ${d.tgtName}`));
      else if (tgt && T.canCtl(tgt) && d.final > 0) {
        const inf = T.info(tgt);
        card.append(h('div', 'rt-row',
          btn('rt-btn primary sm', 'heart', `Aplicar ${d.final} em ${d.tgtName}`, () => hooks.applyDamage(rec)),
          inf?.char && inf.char.d.arm > 0 && btn('rt-btn ghost sm', 'shield', 'Gastar 1 ponto de armadura (−10)', () => hooks.applyDamage(rec, { armor: true }))));
      }
    }
    if (d.kind === 'atk' && r.ok === false) card.append(h('div', 'rt-eff', 'Errou.'));
    if (d.req) card.append(h('div', 'muted', 'pedido do Mestre'));
    const ch = d.ch && mec.chList().find((x) => x.id === d.ch.id);
    hooks.powerCard(rec, card);
    if (ch) card.append(btn('rt-chip', 'dices', ch.nm, () => { S.o2chCur = ch.id; T.go('desafio'); }, 'Abrir o desafio'));
    return card;
  };

  // ------------------------------------------------------------ painel da mesa
  function modPanel(redraw, c = null) {
    const m = mod();
    const box = h('div', 'o2-mods');
    const pav = c ? (T.charById(c.id)?.d || c.d).pavor : 0;
    box.append(
      h('div', 'rt-dk-h', h('b', null, 'Próxima rolagem')),
      h('div', 'rt-row', h('label', null, 'Passos'), h('div', 'rt-seg', [-2, -1, 0, 1, 2].map((v) => h('button', { class: m.steps === v ? 'on' : '', title: v ? `${v > 0 ? 'Aumento' : 'Redução'} de ${Math.abs(v)} passo${Math.abs(v) > 1 ? 's' : ''} (ex.: d6 → d${O.stepDie(6, v)})` : 'Sem mudança', onclick: () => { m.steps = v; redraw(); } }, v > 0 ? '+' + v : v)))),
      h('div', 'rt-row', h('label', null, 'Dado extra'), h('div', 'rt-chips', [4, 6, 8, 10, 12].map((s) => btn('rt-chip' + (m.extra.includes(s) ? ' on' : ''), null, '+d' + s, () => { const i = m.extra.indexOf(s); if (i >= 0) m.extra.splice(i, 1); else if (m.extra.length < 2) m.extra.push(s); else api.toast('No máximo dois dados extras por teste'); redraw(); })))),
      pav ? h('div', 'rt-row', h('label', null, `Pavor d${pav}`), h('div', 'rt-chips', [['ctl', '1 PD: baixar um passo', 'Controla o pavor neste teste'], ['abr', '5 PD: virar dado bônus', 'Abraça o pavor neste teste']].map(([v, l, x]) => btn('rt-chip' + (m.pv === v ? ' on' : ''), null, l, () => { m.pv = m.pv === v ? '' : v; redraw(); }, x)))) : '',
      h('div', 'rt-row', h('label', null, 'DT'), h('select', { class: 'rt-sel', title: 'Dificuldade', onchange: (e) => { if (+e.target.value) m.dt = +e.target.value; redraw(); } }, O.DTS.map(([v, l]) => h('option', { value: v, selected: m.dt === v }, `${l} (${v})`)), O.DTS.some(([v]) => v === m.dt) ? '' : h('option', { value: 0, selected: true }, 'Outra')), h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 40, value: m.dt, onchange: (e) => (m.dt = O.int(e.target.value, O.DT)) }),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: m.long, onchange: (e) => (m.long = e.target.checked) }), 'Alcance longo'),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: m.cover, onchange: (e) => (m.cover = e.target.checked) }), 'Cobertura')),
      h('p', 'muted o2-tip', 'Rola atributo + perícia e soma (até 4 dados, somam os 3 maiores). Dois dados iguais em 6 ou mais: crítico. Tudo 1: falha crítica. No máximo dois aumentos de passo, dois dados extras e +2 por teste. A DT não vale para ataques (7).'),
    );
    return box;
  }
  hooks.renderDock = (dock) => {
    const infos = T.infos();
    const actor = infos.find((i) => i.id === S.actor);
    const target = infos.find((i) => i.id === S.target);
    const c = actor?.char || (!actor && T.myChar()) || null;
    const col1 = h('div', 'rt-dk actor');
    const col2 = h('div', 'rt-dk acts');
    const col3 = h('div', 'rt-dk mods');
    const redraw = () => T.renderDock();
    if (!actor && !c) col1.append(h('div', 'rt-empty', gm() ? 'Clique num token para agir com ele.' : 'Crie o seu personagem na aba Ficha e peça para o Mestre pôr você no mapa.'), !gm() ? btn('rt-btn primary', 'scroll', 'Abrir a ficha', () => T.go('ficha')) : '');
    else {
      const can = actor ? T.canCtl(actor.tok) : true;
      const st = actor || hooks.info({ cid: c.id }, { id: '', tok: null });
      col1.append(h('div', 'rt-dk-h', h('b', null, st.name), st.npc ? h('span', 'muted', `RD ${st.rd || 0}`) : h('span', 'muted', `${O.PERFIS.find((p) => p.id === c.d.perfil)?.n || ''}${c.d.voc ? ' · ' + c.d.voc : ''} · Nível ${c.d.lv}`)));
      if (can) {
        col1.append(T.vital('PV', 'pv', st.pv, st.pvMax, (v) => hooks.setVital(actor || { char: c }, 'pv', v)));
        if (st.pdMax) col1.append(T.vital('PD', 'pm', st.pd, st.pdMax, (v) => hooks.setVital(actor || { char: c }, 'pd', v)));
        if (c) {
          col1.append(h('div', 'rt-row o2-mini',
            h('label', null, 'Armadura'), T.stepper(c.d.arm, (v) => T.putChar(c, { ...T.charById(c.id).d, arm: O.clamp(v, 0, 20) }), 'Pontos de armadura: gaste 1 para reduzir um dano em 10'),
            h('label', null, 'Pavor'), dieSel(c.d.pavor, (v) => T.putChar(c, { ...T.charById(c.id).d, pavor: v }), [0, 4, 6, 8, 10, 12], 'Dado de pavor: anula, na soma, os dados menores que ele. Some quando rolar 1.')));
          if (!actor && !T.isGuest()) col1.append(btn('rt-btn primary sm', 'plus', 'Pôr meu personagem no mapa', () => T.placeChar(c)));
        }
        const condNames = st.conds.map((id) => O.CONDS.find((x) => x.id === id)?.n || id);
        const pop = h('div', 'rt-pop o2-conds', O.CONDS.map((x) => h('label', { class: 'rt-check', title: x.x }, h('input', { type: 'checkbox', checked: st.conds.includes(x.id), onchange: (e) => T.setConds(actor || { char: T.charById(c.id), conds: c.d.conds }, e.target.checked ? [...new Set([...st.conds, x.id])] : st.conds.filter((y) => y !== x.id)) }), x.n)));
        pop.hidden = !S.o2cond;
        col1.append(h('button', { class: 'rt-chip', onclick: () => { S.o2cond = !S.o2cond; pop.hidden = !S.o2cond; } }, ic('flame'), condNames.length ? condNames.join(', ') : 'Condições'), pop);
        if (gm() && actor && !actor.char) col1.append(h('div', 'rt-row',
          T.visBtn(actor),
          h('select', { class: 'rt-sel', onchange: (e) => T.putTok(actor.tok, { side: e.target.value }) }, [['e', 'Inimigo'], ['a', 'Aliado'], ['n', 'Neutro']].map(([v, l]) => h('option', { value: v, selected: actor.side === v }, l))),
          btn('rt-chip', 'image', 'Sprite', () => T.pickImage((id) => T.putTok(api.get(actor.id), { img: id }))),
          btn('rt-chip danger', 'x', 'Tirar', () => api.put({ k: 'rpgk', id: actor.id, del: true }))));
        else if (actor && actor.char) col1.append(h('div', 'rt-row', btn('rt-chip danger', 'x', 'Tirar do mapa', () => T.unplaceTok(actor.tok))));
      } else col1.append(h('div', 'muted', 'Você não controla este token.'));
      // ações
      if (can) {
        const src = actor || { char: c, at: O.atNow(c.d), id: '', name: c.d.name, conds: c.d.conds };
        const weapons = src.char ? src.char.d.inv.filter((i) => i.w) : (src.mon?.atk || []);
        const atkRow = h('div', 'rt-acts-row');
        const list = weapons.length ? weapons : src.char ? [{ n: 'Desarmado', m: 0, rg: 'cac', tp: 'impacto' }] : [];
        for (const w of list) atkRow.append(h('button', { class: 'rt-act atk', title: target ? `Atacar ${target.name}` : 'Sem alvo: só rola o ataque', onclick: () => hooks.attack(src, w, target) }, ic(w.rg === 'dist' ? 'crosshair' : 'swords'), h('span', null, h('b', null, w.n), h('small', null, `RA${w.m ? (w.m > 0 ? ' +' : ' −') + Math.abs(w.m) : ''}${w.rg === 'dist' ? ' · dist.' : ''}`))));
        if (!list.length) atkRow.append(h('span', 'muted', 'Sem ataques.'));
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Atacar'), target ? h('span', 'rt-tgt', ic('target'), target.name, target.rd && gm() ? ` · RD ${target.rd}` : '') : h('span', 'muted', gm() ? 'botão direito num token para mirar' : 'clique num inimigo para mirar')), atkRow);
        const aiming = (src.char ? T.charById(src.char.id).d.conds : src.conds || []).includes('mirando');
        const setAim = () => { const l = src.char ? T.charById(src.char.id).d.conds : src.conds || []; const nx = aiming ? l.filter((x) => x !== 'mirando') : [...l, 'mirando']; if (src.char) T.putChar(src.char, { ...T.charById(src.char.id).d, conds: nx }); else T.setConds(src, nx); T.renderDock(); };
        const mv = h('select', { class: 'rt-sel grow', title: 'O app rola o seu lado e diz contra o que o outro testa' }, h('option', { value: '' }, 'Defender-se, fintar, manobras…'), MOVES.map(([id, n]) => h('option', { value: id }, n)));
        mv.onchange = () => { const v = mv.value; mv.value = ''; if (v) moveRoll(src, v); };
        col2.append(h('div', 'rt-acts-row', btn('rt-chip' + (aiming ? ' on' : ''), 'crosshair', aiming ? 'Mirando: +d6' : 'Mirar', setAim, 'Fase geral: na próxima rodada, +d6 no ataque à distância contra o alvo'), mv));
        const tests = h('div', 'rt-acts-row');
        for (const a of O.AT) tests.append(h('button', { class: 'rt-act attr', style: { '--c': a.c }, title: `Teste de ${a.n} (d${src.at?.[a.id] || 6} + d4)`, onclick: () => hooks.testAttr(src.id ? src : null, a.id, src.char) }, h('b', null, a.s), h('small', null, 'd' + (src.at?.[a.id] || 6))));
        const rows = O.skillRows(src.char ? src.char.d.set : setOf());
        const sel = h('select', { class: 'rt-sel grow' }, h('option', { value: '' }, 'Perícia…'), rows.map((r) => h('option', { value: r.key }, `${r.n} d${src.char ? O.skDie(src.char.d, r.key) : O.skDie(src, r.key)}`)));
        sel.onchange = () => {
          if (sel.value) (src.char ? hooks.testSkill(src.char, sel.value, actor) : npcTest(src, sel.value));
          sel.value = '';
        };
        tests.append(sel);
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Testes')), tests);
        if (src.char) hooks.powerRow(src.char, col2, redraw);
        if (src.char) col2.append(h('div', 'rt-acts-row',
          btn('rt-btn ghost sm', 'heart-crack', `Lesão (DT ${7 + 3 * src.char.d.les})`, () => hooks.lesao(src.char, actor, 'les'), 'Físico + Vigor quando chega a 0 PV ou sofre dano com 0 PV'),
          btn('rt-btn ghost sm', 'brain', `Trauma (DT ${7 + 3 * src.char.d.tra})`, () => hooks.lesao(src.char, actor, 'tra'), 'Emoção + Disciplina quando chega a 0 PD ou sofre dano emocional com 0 PD'),
          btn('rt-chip', 'rotate-ccw', 'Fim da cena', () => T.putChar(src.char, O.endScene(T.charById(src.char.id).d)), 'Condições somem, 0 PV volta a 1, DTs de lesão e trauma voltam para 7, a barra de Ímpeto e os marcadores esvaziam, poderes de uma vez por cena liberam')));
        if (src.mon && gm()) col2.append(h('div', 'rt-acts-row', btn('rt-btn primary sm', 'scroll', src.mon.hab?.length ? 'Ficha e habilidades' : 'Ficha da criatura', () => T.fichaCriatura(src.id), 'Só o Mestre abre: habilidades, ataques e fases da luta'), faseDe(src.mon) ? h('span', 'rt-tag', faseDe(src.mon).n) : null));
        if (src.mon?.ab && !src.mon.hab?.length) col2.append(h('div', 'rt-mod', src.mon.ab));
      }
    }
    col3.append(modPanel(redraw, c));
    dock.replaceChildren(col1, col2, col3);
  };

  // ------------------------------------------------------------ pedido de teste do Mestre
  hooks.reqOptions = () => {
    const rows = O.skillRows(setOf());
    return [['Perícias', rows.map((r) => [r.key, r.n])], ['Atributos', O.AT.map((a) => ['at:' + a.id, a.n])]];
  };
  hooks.renderReq = (box, q, c) => {
    const isAt = String(q.sk).startsWith('at:');
    const name = isAt ? O.AT_BY[q.sk.slice(3)]?.n : O.skillName(q.sk);
    box.replaceChildren(
      h('span', null, ic('crown'), h('b', null, 'O Mestre pediu: '), `teste de ${name}${q.df && !q.hide ? ` (DT ${q.df})` : ''}`),
      c ? btn('rt-btn primary', 'dices', 'Rolar', () => {
        const inf = T.infos().find((i) => i.char?.id === c.id);
        let d;
        if (isAt) {
          const a = q.sk.slice(3);
          d = test({ label: 'Teste de ' + name, sub: `${name} d${O.atDie(c.d, a)} + d4`, at: O.atDie(c.d, a), sk: 4, inf, c, attr: a, dt: q.df || O.DT });
        } else d = charTest(c, q.sk, inf, q.df || O.DT);
        d.req = q.id;
        if (q.hide) { d.r = { ...d.r, dt: 0 }; delete d.r.ok; }
        d.total = d.r.total;
        d.ok = d.r.ok;
        T.log(d);
      }) : h('span', 'muted', 'Crie sua ficha para rolar.'),
    );
  };

  // ------------------------------------------------------------ ficha
  function setOwner(c, uid) {
    if (!c || uid === c.uid) return;
    const on = !T.isGmUid(uid) && !T.chars().some((x) => x.uid === uid && x.id !== c.id && x.d.on);
    api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid, d: O.cleanChar({ ...c.d, on, player: T.isGmUid(uid) ? '' : T.userName(uid) }) });
    for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ ...t, uid });
    T.renderTab();
  }
  hooks.setOwner = setOwner;
  function newChar(set, ready) {
    const d = ready ? O.cleanChar(P.readyChar(ready)) : O.newChar('', set || setOf());
    d.on = !T.myChars().some((x) => x.d.on);
    d.player = gm() ? '' : me.name;
    const id = 'rpgc:' + O.rid(12);
    api.put({ k: 'rpgc', id, cp: S.cp, uid: me.id, d });
    S.cid = id;
    S.o2ready = false;
    setTimeout(() => T.renderTab(), 30);
  }
  // as cinco fichas prontas do playtest gamma
  const readyBox = () => h('section', 'o2-card o2-ready', h('h3', null, 'Fichas prontas ', h('small', 'muted', 'playtest gamma, nível 6')),
    h('div', 'o2-readyg', P.READY.map((x) => h('button', { class: 'o2-readyc p-' + x.perfil, title: x.hist, onclick: () => newChar('mod', x.id) },
      h('b', null, x.name), h('small', null, `${O.PERFIS.find((p) => p.id === x.perfil).n} · ${x.voc}`),
      h('span', null, `FIS d${x.at.fis} · MEN d${x.at.men} · EMO d${x.at.emo}`), h('span', null, `PV ${x.pvMax} · PD ${x.pdMax}`), h('em', null, x.hab.map((y) => y.n).join(', '))))),
    note('A ficha vem com perícias, poderes e relações. O equipamento, o pecado e a arte ficam para você pôr.'));
  hooks.renderFicha = (body) => {
    const mine = T.myChars();
    const list = gm() ? T.chars() : mine;
    let c = T.charById(S.cid);
    if (!c || !(gm() || c.uid === me.id)) c = T.myChar() || list[0] || null;
    S.cid = c?.id || '';
    const head = h('div', 'rt-fhead o2-fhead',
      c && T.portrait(c, 'md'),
      h('select', { class: 'rt-sel', onchange: (e) => { S.cid = e.target.value; T.renderTab(); } }, list.length ? list.map((x) => h('option', { value: x.id, selected: x.id === S.cid }, `${x.d.name || 'Sem nome'}${gm() ? ' — ' + (T.isGmUid(x.uid) ? 'NPC' : T.userName(x.uid)) : ''}${x.d.on ? ' ★' : ''}`)) : [h('option', null, '(nenhum personagem)')]),
      btn('rt-btn primary', 'plus', 'Novo personagem', () => newChar()),
      T.arsenalBtn(c),
      btn('rt-btn ghost', 'users', 'Fichas prontas', () => { S.o2ready = !S.o2ready; T.renderTab(); }, 'Raven, Heitor, Amanda, Antônio e Val'),
      gm() && c && h('label', 'op-owner', h('span', null, 'Joga com'), h('select', { class: 'rt-sel', onchange: (e) => setOwner(c, e.target.value) },
        h('option', { value: me.id, selected: T.isGmUid(c.uid) }, 'Mestre (NPC)'),
        api.users().filter((u) => !T.isGmUid(u.id)).map((u) => h('option', { value: u.id, selected: c.uid === u.id }, u.name)))),
      c && c.uid === me.id && T.canEditChar(c) && h('span', 'o2-imgslot'),
      c && btn('rt-btn ghost', 'download', 'Exportar', () => T.exportChar(c)),
      btn('rt-btn ghost', 'upload', 'Importar', () => T.importCharFile()),
      c && c.uid === me.id && !c.d.on && btn('rt-btn ghost', 'check', 'Jogar com este', () => { for (const o of mine) if (o.d.on && o.id !== c.id) T.putChar(o, { ...o.d, on: false }); T.putChar(c, { ...c.d, on: true }); T.renderTab(); }),
      c && T.canEditChar(c) && btn('rt-btn ghost danger', 'x', 'Apagar', async () => {
        if (!(await window.askConfirm(`Apagar a ficha de ${c.d.name || 'sem nome'}?\n\nNão dá para desfazer.`, { ok: 'Apagar', danger: true }))) return;
        for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ k: 'rpgk', id: t.id, del: true });
        api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid: c.uid, del: true });
        S.cid = '';
        T.renderTab();
      }),
    );
    if (!c) {
      return fill(body, h('div', 'rt-ficha o2-ficha', head, h('div', 'o2-empty',
        h('div', 'o2-seal', ic('fingerprint', 'md')), h('b', null, 'Você ainda não tem um personagem.'),
        h('span', null, 'Em Ordem 2 você começa como um sobrevivente: uma pessoa comum diante do paranormal. Escolha o perfil, os dados dos atributos e das perícias, e anote PV e PD.'),
        h('div', 'rt-row', btn('rt-btn primary big', 'plus', 'Criar personagem (moderno)', () => newChar('mod')), btn('rt-btn ghost', 'plus', 'Criar personagem (medieval)', () => newChar('vig'))),
        btn('rt-btn ghost', 'upload', 'Importar uma ficha', () => T.importCharFile())), readyBox()));
    }
    const can = T.canEditChar(c);
    const cur = () => T.charById(c.id)?.d || c.d;
    // cliques, listas e caixinhas redesenham a ficha; digitação não, porque trocar a tela ao sair do campo engoliria o próximo clique
    const save = (patch) => {
      T.putChar(c, { ...cur(), ...patch });
      const ev = window.event;
      if (ev?.type === 'click' || (ev?.type === 'change' && ev.target?.matches?.('select, input[type=checkbox]'))) setTimeout(() => S.tab === 'ficha' && T.renderTab());
    };
    const inp = (key, ph, max = 60, props = {}) => h('input', { class: 'rt-in', value: c.d[key], placeholder: ph, maxLength: max, disabled: !can, onchange: (e) => save({ [key]: e.target.value }), ...props });
    const area = (key, ph, rows = 4) => h('textarea', { class: 'rt-in', rows, placeholder: ph, disabled: !can, onchange: (e) => save({ [key]: e.target.value }) }, c.d[key]);
    const inf = T.infos().find((i) => i.char?.id === c.id);
    const rollSk = (key) => { hooks.testSkill(T.charById(c.id), key, inf); };

    // cabeçalho do dossiê
    const id = h('section', 'o2-card o2-id',
      h('div', 'o2-grid3',
        h('label', 'rt-f', h('span', null, 'Nome'), inp('name', 'Nome do personagem')),
        h('label', 'rt-f', h('span', null, 'Vocação'), inp('voc', 'O que tende a fazer bem'), h('div', 'rt-chips', P.VOCS.filter((v) => v.pf === c.d.perfil).map((v) => btn('rt-chip' + (c.d.voc === v.n ? ' on' : ''), null, v.n, () => can && save({ voc: v.n }), 'Vocação do playtest gamma'))) ),
        h('label', 'rt-f', h('span', null, 'Cenário'), h('select', { class: 'rt-sel', disabled: !can, onchange: (e) => save({ set: e.target.value }) }, Object.values(O.SETTINGS).map((s) => h('option', { value: s.id, selected: c.d.set === s.id }, s.n))))),
      h('div', 'o2-perfis', O.PERFIS.map((p) => h('button', { class: 'o2-perfil' + (c.d.perfil === p.id ? ' on' : ''), disabled: !can, onclick: () => save({ perfil: p.id }), title: p.x }, h('b', null, p.n), h('small', null, p.x)))),
      h('div', 'o2-grid3',
        h('label', 'rt-f', h('span', null, 'Nível (1 a 10)'), T.stepper(c.d.lv, (v) => can && save({ lv: O.clamp(v, 1, 10) }))),
        h('label', 'rt-f', h('span', null, 'NEX % (paranormal)'), T.stepper(c.d.nex, (v) => can && save({ nex: O.clamp(v, 0, 99) }))),
        h('label', 'rt-f', h('span', null, 'Patamar'), h('select', { class: 'rt-sel', disabled: !can, title: 'Soma nas tabelas de lesão e trauma', onchange: (e) => save({ pat: e.target.value }) }, O.PATAMARES.map(([v, n, b]) => h('option', { value: v, selected: c.d.pat === v }, `${n}${b ? ' (+' + b + ')' : ''}`))))));

    // atributos
    const ats = h('section', 'o2-card', h('h3', null, 'Atributos ', h('small', 'muted', `${O.atSteps(c.d)} passos acima de d4${c.d.set === 'mod' ? ` (cada ficha pronta de nível 6 tem ${P.READY_STEPS})` : ''}`)),
      h('div', 'o2-ats', O.AT.map((a) => h('div', { class: 'o2-at', style: { '--c': a.c } },
        h('b', null, a.n), h('small', 'muted', a.x),
        h('div', 'rt-row', dieSel(c.d.at[a.id], (v) => can && save({ at: { ...cur().at, [a.id]: v } }), [4, 6, 8, 10, 12, 20], O.AT_SCALE[c.d.at[a.id]]),
          btn('rt-btn ghost sm', 'dices', null, () => hooks.testAttr(inf || null, a.id, T.charById(c.id)), `Teste de ${a.n}`)),
        h('small', 'o2-scale', O.AT_SCALE[c.d.at[a.id]])))));

    // vitais
    const vit = h('section', 'o2-card o2-vit', h('h3', null, 'Vida e determinação'),
      h('div', 'o2-grid3',
        h('div', 'o2-vbox pv', h('label', null, 'Pontos de Vida'), h('div', 'o2-vl', h('small', null, 'Atual'), T.stepper(c.d.pv, (v) => save({ pv: O.clamp(v, 0, cur().pvMax) }))), h('div', 'o2-vl', h('small', null, 'Máximo'), can ? T.stepper(c.d.pvMax, (v) => save({ pvMax: O.clamp(v, 1, 99) })) : h('b', null, c.d.pvMax))),
        h('div', 'o2-vbox pd', h('label', null, 'Determinação'), h('div', 'o2-vl', h('small', null, 'Atual'), T.stepper(c.d.pd, (v) => save({ pd: O.clamp(v, 0, cur().pdMax) }))), h('div', 'o2-vl', h('small', null, 'Máximo'), can ? T.stepper(c.d.pdMax, (v) => save({ pdMax: O.clamp(v, 1, 99) })) : h('b', null, c.d.pdMax))),
        h('div', 'o2-vbox', h('label', null, 'Armadura e pavor'), h('div', 'o2-vl', h('small', null, 'Armadura'), T.stepper(c.d.arm, (v) => save({ arm: O.clamp(v, 0, 20) }), 'Pontos de armadura: gaste 1 para reduzir um dano em 10')), h('div', 'o2-vl', h('small', null, 'Pavor'), dieSel(c.d.pavor, (v) => save({ pavor: v }), [0, 4, 6, 8, 10, 12], 'Dado de pavor')))),
      h('div', 'rt-row', btn('rt-btn ghost sm', 'heart-crack', `Teste de lesão (DT ${7 + 3 * c.d.les})`, () => hooks.lesao(T.charById(c.id), inf, 'les')), btn('rt-btn ghost sm', 'brain', `Teste de trauma (DT ${7 + 3 * c.d.tra})`, () => hooks.lesao(T.charById(c.id), inf, 'tra')),
        btn('rt-chip', 'rotate-ccw', 'Fim da cena', () => save(O.endScene(cur())), 'Condições, 0 PV volta a 1, DTs de lesão e trauma, Ímpeto, marcadores e poderes de uma vez por cena')),
      c.d.pavor ? note('Pavor: em "Próxima rolagem" dá para gastar 1 PD e baixar o dado um passo, ou 5 PD e virar ele um dado bônus. Se o pavor rolar 1, o medo passa sozinho.') : null);

    // perícias
    const rows = O.skillRows(c.d.set);
    const sks = h('section', 'o2-card', h('h3', null, 'Perícias ', h('small', 'muted', 'd4 destreinado · d6 treinado · d8 especialista · d10 mestre · d12 grão-mestre')),
      h('div', 'o2-sks', rows.map((r) => h('div', 'o2-sk' + (O.skDie(c.d, r.key) > 4 ? ' tr' : ''),
        h('button', { class: 'o2-skn', title: `${r.base.x} Rolar ${O.AT_BY[r.at].n} + ${r.n}`, onclick: () => rollSk(r.key) }, ic('dices'), h('span', null, r.sp || r.n), h('em', null, (r.sp ? r.base.n + ' · ' : '') + O.AT_BY[r.at].s)),
        dieSel(O.skDie(c.d, r.key), (v) => { if (!can) return; const sk = { ...cur().sk }; if (v === 4) delete sk[r.key]; else sk[r.key] = v; save({ sk }); }, [4, 6, 8, 10, 12, 20], O.SK_SCALE[O.skDie(c.d, r.key)])))),
    );

    // itens e armas
    const items = cur().inv;
    const setInv = (inv) => save({ inv });
    const load = O.loadOf(cur());
    const buy = O.buyOf(cur());
    const upd = (i, patch) => { const n = [...cur().inv]; n[i] = { ...n[i], ...patch }; setInv(n); };
    const num1 = (v) => String(v).replace('.', ',');
    const loadBox = cur().set !== 'mod' ? null : h('div', 'o2-load ' + load.st,
      h('div', 'o2-bar' + (load.st ? ' ' + load.st : ''), h('i', { style: { width: `${Math.min(100, (100 * load.used) / load.max)}%` } }), h('span', null, `${num1(load.used)} de ${load.free} espaços`)),
      h('small', 'muted', load.st === 'over' ? `Carga demais: não dá para carregar mais de ${load.max} espaços.` : load.st === 'slow' ? `Lento: passou de ${load.free} espaços (−2 passos em Acrobacia, Atletismo e Luta). O máximo é ${load.max}.` : `Até ${load.free} espaços sem penalidade; até ${load.max}, fica lento.`));
    const itemPic = (f) => { const n = h('img', { alt: '', loading: 'lazy', draggable: false }); api.fileUrl(f, c.uid).then((u) => u || api.fileUrl(f, api.gm())).then((u) => u && (n.src = u)); return n; };
    const itemView = (it, i) => {
      const same = () => cur().inv[i]?.n === it.n; // a lista pode ter mudado com a janela aberta
      const setPic = (img) => { if (same()) upd(i, { img }); m.close(); };
      const m = T.modal(it.n, h('div', 'rt-wiz o2-itview', it.img ? itemPic(it.img) : null,
        can ? h('textarea', { class: 'rt-in', rows: 3, maxLength: 300, placeholder: 'Descrição', 'aria-label': 'Descrição do item', onchange: (e) => same() && upd(i, { x: e.target.value }) }, it.x || '') : it.x ? h('p', null, it.x) : null,
        can ? h('div', 'rt-row', btn('rt-btn ghost sm', 'image', it.img ? 'Trocar a imagem' : 'Pôr uma imagem', () => T.pickImage(setPic, 8)), it.img ? btn('rt-btn ghost sm', 'x', 'Tirar a imagem', () => setPic('')) : null, T.isGm() && it.img ? btn('rt-btn ghost sm', 'tv', 'Mostrar na tela', () => T.telaShow({ k: 'item', t: it.n, x: it.x || '', f: it.img })) : null) : null));
    };
    const inv = h('section', 'o2-card', h('h3', null, 'Equipamento'), loadBox,
      c.d.set === 'mod' && h('div', 'rt-row o2-buy',
        h('label', 'rt-f inline', h('span', null, 'Riqueza'), h('select', { class: 'rt-sel', disabled: !can, title: 'Define quantos itens de cada preço você tem no começo de cada missão', onchange: (e) => save({ riq: +e.target.value }) }, O.WEALTH.map(([n], i) => h('option', { value: i + 1, selected: cur().riq === i + 1 }, n)))),
        h('small', 'muted', 'Espaços de compra livres: ' + (buy.left.map((n, i) => (i && O.WEALTH[cur().riq - 1][i] ? `${O.ROMAN[i]} ${n >= 99 ? 'à vontade' : n}` : '')).filter(Boolean).join(' · '))),
        buy.miss ? h('span', 'rt-tag bad', `${buy.miss} item${buy.miss > 1 ? 's' : ''} além da riqueza`) : null),
      h('div', 'o2-list', items.map((it, i) => h('div', 'o2-item',
        (it.img || it.x || can) && h('button', { type: 'button', class: 'o2-itpic', title: it.img || it.x ? 'Ver o item' : 'Pôr imagem ou descrição', onclick: () => itemView(it, i) }, it.img ? itemPic(it.img) : ic(it.x ? 'scroll' : 'image')),
        h('input', { class: 'rt-in', value: it.n, disabled: !can, onchange: (e) => { const n = [...items]; n[i] = { ...it, n: e.target.value }; setInv(n); } }),
        h('label', { class: 'rt-check', title: 'Marque se é uma arma (aparece em Atacar, na mesa)' }, h('input', { type: 'checkbox', checked: it.w, disabled: !can, onchange: (e) => { const n = [...items]; n[i] = { ...it, w: e.target.checked }; setInv(n); } }), 'Arma'),
        it.w && h('select', { class: 'rt-sel', disabled: !can, onchange: (e) => { const n = [...items]; n[i] = { ...it, rg: e.target.value }; setInv(n); } }, [['cac', 'Corpo a corpo'], ['dist', 'À distância']].map(([v, l]) => h('option', { value: v, selected: it.rg === v }, l))),
        it.w && h('label', 'rt-f inline', h('span', null, 'Dano RA +'), h('input', { class: 'rt-in sm', type: 'number', value: it.m, disabled: !can, onchange: (e) => { const n = [...items]; n[i] = { ...it, m: O.int(e.target.value) }; setInv(n); } })),
        it.w && it.rg === 'dist' && h('label', { class: 'rt-check', title: 'Vale para Para Bellum e Linha de Tiro' }, h('input', { type: 'checkbox', checked: it.fg, disabled: !can, onchange: (e) => { const n = [...items]; n[i] = { ...it, fg: e.target.checked }; setInv(n); } }), 'Arma de fogo'),
        c.d.set === 'mod' && h('label', 'rt-f inline', h('span', null, 'Espaços'), h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 20, step: 0.5, value: it.esp, disabled: !can, title: 'Item comum 1; leve ou consumível 0,5; arma de duas mãos ou volumoso 2; corpo de uma pessoa 5', onchange: (e) => upd(i, { esp: e.target.value }) })),
        c.d.set === 'mod' && h('select', { class: 'rt-sel', disabled: !can, title: 'Preço: gasta um espaço de compra. Nulo não gasta (e é o caso das ferramentas da Ordem)', onchange: (e) => upd(i, { pr: +e.target.value }) }, O.PRICES.map((n, k) => h('option', { value: k, selected: it.pr === k }, k ? 'Preço ' + n : 'Sem preço'))),
        it.w && h('select', { class: 'rt-sel', disabled: !can, title: 'Tipo de dano', onchange: (e) => upd(i, { tp: e.target.value }) }, O.DMG_TYPES.map(([v, l]) => h('option', { value: v, selected: (it.tp || '') === v }, l))),
        it.w && it.rg === 'dist' && h('label', { class: 'rt-f inline', title: 'Cada disparo gasta uma. Um pacote traz 10. Vazio: o app não conta' }, h('span', null, 'Munição'), h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 999, value: it.mu ?? '', disabled: !can, onchange: (e) => upd(i, { mu: e.target.value === '' ? null : O.int(e.target.value) }) })),
        it.w && h('details', { class: 'o2-wab', open: S.o2wab === i, ontoggle: (e) => { if (e.target.open) S.o2wab = i; else if (S.o2wab === i) S.o2wab = -1; } }, h('summary', null, it.ab?.length ? it.ab.map((a) => O.WEAPON_AB.find((y) => y.id === a).n).join(', ') : 'Habilidades da arma', it.ns ? ' · não sabe usar' : ''),
          h('div', 'rt-chips', O.WEAPON_AB.map((a) => btn('rt-chip' + (it.ab?.includes(a.id) ? ' on' : ''), null, a.n, () => can && upd(i, { ab: it.ab?.includes(a.id) ? it.ab.filter((y) => y !== a.id) : [...(it.ab || []), a.id] }), a.x + (a.auto ? ' O app já conta.' : '')))),
          h('label', { class: 'rt-check', title: 'Dois passos a menos no ataque' }, h('input', { type: 'checkbox', checked: !!it.ns, disabled: !can, onchange: (e) => upd(i, { ns: e.target.checked }) }), 'Não sei usar esta arma')),
        can && btn('rt-ib', 'x', null, () => setInv(items.filter((_, j) => j !== i)), 'Tirar')))),
      can && btn('rt-btn ghost sm', 'plus', 'Adicionar item', () => setInv([...cur().inv, { n: 'Item novo', m: 0, x: '', w: false, rg: 'cac', esp: 1 }])),
      note('Dano de um ataque = rolagem alta (RA) + o bônus da arma. No crítico soma também a segunda maior.'));

    // habilidades
    const habs = cur().hab;
    const pwLeft = P.POWERS.filter((p) => !P.hasPw(cur(), p.id));
    const hab = h('section', 'o2-card', h('h3', null, 'Poderes'),
      note('Uma do perfil, uma da vocação e as que vierem com o nível e o treino. Os da lista do playtest gamma já funcionam sozinhos nas rolagens; os outros ficam como anotação.'),
      h('div', 'o2-list', habs.map((x, i) => h('div', 'o2-hab' + (x.p ? ' known' : ''),
        h('input', { class: 'rt-in', value: x.n, disabled: !can, onchange: (e) => { const n = [...habs]; n[i] = { ...x, n: e.target.value }; save({ hab: n }); } }),
        h('textarea', { class: 'rt-in', rows: 2, disabled: !can, onchange: (e) => { const n = [...habs]; n[i] = { ...x, x: e.target.value }; save({ hab: n }); } }, x.x),
        h('label', { class: 'rt-f inline', title: 'Espaços para marcar na ficha (ex.: Ímpeto tem 3). 0 = sem espaços' }, h('span', null, 'Espaços'), T.stepper(x.sp || 0, (v) => { const n = [...habs]; n[i] = { ...x, sp: O.clamp(v, 0, 10), u: Math.min(x.u || 0, O.clamp(v, 0, 10)) }; save({ hab: n }); })),
        can && btn('rt-ib', 'x', null, () => save({ hab: habs.filter((_, j) => j !== i) }), 'Tirar')))),
      can && h('div', 'rt-row',
        h('select', { class: 'rt-sel grow', onchange: (e) => { if (e.target.value) save({ hab: [...habs, P.habOf(e.target.value)] }); } }, h('option', { value: '' }, 'Adicionar um poder do playtest gamma…'),
          O.PERFIS.map((p) => h('optgroup', { label: p.n }, pwLeft.filter((x) => x.pf === p.id).map((x) => h('option', { value: x.id, title: x.x }, x.n + (x.voc ? ' (vocação)' : '')))))),
        btn('rt-btn ghost sm', 'plus', 'Outro', () => save({ hab: [...habs, { n: 'Poder', x: '' }] }))));

    // relações
    const rels = cur().rel;
    const GR = [0, 1, 2, 3].map((g) => `${O.relName(cur().set, g)}${g ? ` (d${O.REL_DIE[g]})` : ''}`);
    const isMod = cur().set === 'mod';
    const rel = h('section', 'o2-card', h('h3', null, 'Relações'),
      note(`De 0 a 3 pontos. Invoque uma relação (uma vez por missão) descrevendo o que sente pela pessoa: ${O.relName(cur().set, 1).toLowerCase()} dá +d6, ${O.relName(cur().set, 2).toLowerCase()} +d8, ${O.relName(cur().set, 3).toLowerCase()} +d12 num teste ligado a ela (ou ao ajudá-la). Com 2 ou 3 pontos também dá para motivar a pessoa, para ela recuperar PD.`),
      h('div', 'o2-list', rels.map((x, i) => h('div', 'o2-rel' + (x.used ? ' used' : ''),
        h('input', { class: 'rt-in', value: x.n, placeholder: 'Com quem', disabled: !can, onchange: (e) => { const n = [...rels]; n[i] = { ...x, n: e.target.value }; save({ rel: n }); } }),
        h('select', { class: 'rt-sel', disabled: !can, onchange: (e) => { const n = [...rels]; n[i] = { ...x, g: +e.target.value }; save({ rel: n }); } }, [0, 1, 2, 3].map((g) => h('option', { value: g, selected: x.g === g }, GR[g]))),
        x.g > 0 && btn('rt-btn ghost sm', x.used ? 'rotate-ccw' : 'heart', x.used ? 'Já invocada' : 'Invocar', () => {
          const n = [...rels];
          n[i] = { ...x, used: !x.used };
          save({ rel: n });
          if (!x.used) {
            mod().extra = [...mod().extra.slice(0, 1), O.REL_DIE[x.g]];
            T.note(`${c.d.name || 'Alguém'} invoca a relação com ${x.n} (${GR[x.g]}).`, 'sys');
            api.toast(`+d${O.REL_DIE[x.g]} na próxima rolagem`);
          }
        }, x.used ? 'Desmarcar (nova missão)' : 'Põe o dado da relação na próxima rolagem'),
        can && btn('rt-ib', 'x', null, () => save({ rel: rels.filter((_, j) => j !== i) }), 'Tirar'),
        h('input', { class: 'rt-in o2-relx', value: x.x, placeholder: 'O que sente por essa pessoa', maxLength: 300, disabled: !can, onchange: (e) => { const n = [...rels]; n[i] = { ...x, x: e.target.value }; save({ rel: n }); } })))),
      can && btn('rt-btn ghost sm', 'plus', 'Adicionar relação', () => save({ rel: [...rels, { n: '', g: 1, x: '', used: false }] })));

    // marcas (lesões e traumas permanentes), condições e notas
    const marks = cur().marks;
    const marksBox = h('section', 'o2-card', h('h3', null, 'Lesões e traumas'),
      marks.length ? h('div', 'o2-list', marks.map((m, i) => h('div', 'o2-mark', h('span', null, m), can && btn('rt-ib', 'x', null, () => save({ marks: marks.filter((_, j) => j !== i) }), 'Curado')))) : note('Nenhuma sequela. Os testes de lesão e trauma que falharem mostram o efeito sorteado; anote aqui os permanentes.'),
      can && (() => {
        const i = h('input', { class: 'rt-in', placeholder: 'Ex.: Sem olho (−1 em Percepção e Pontaria)', maxLength: 200 });
        return h('div', 'rt-row', i, btn('rt-btn ghost sm', 'plus', 'Anotar', () => { if (i.value.trim()) save({ marks: [...marks, i.value.trim()] }); }));
      })());
    // quem tem 3 pontos de relação com você contou o pecado dele
    const nk = (x) => O.norm(x).trim();
    const told = !isMod || !cur().name ? [] : T.chars().filter((x) => x.id !== c.id && x.d.pecado && x.d.name && x.d.rel.some((y) => y.g === 3 && nk(y.n) === nk(cur().name)));
    const pess = h('section', 'o2-card', h('h3', null, 'Pessoal'),
      h('label', 'rt-f', h('span', null, 'Idade'), inp('idade', 'Ex.: 29', 20)),
      isMod ? h('label', 'rt-f', h('span', null, 'Seu pecado'), area('pecado', 'Algo ruim que você fez e que ainda pesa', 3)) : null,
      isMod ? note('Só sabem do seu pecado o Mestre e as pessoas com quem você tem 3 pontos de relação.') : null,
      told.map((x) => h('div', 'o2-mark', h('span', null, h('b', null, `Pecado de ${x.d.name}: `), x.d.pecado))),
      h('label', 'rt-f', h('span', null, 'Aparência'), area('look', 'Como é, o que veste, marcas', 2)),
      h('label', 'rt-f', h('span', null, 'Histórico'), area('hist', 'De onde vem, o que perdeu, o que quer', 4)),
      h('label', 'rt-f', h('span', null, 'Anotações'), area('notes', 'Pistas, nomes, lugares', 4)));
    // a ficha em si, no modelo das fichas prontas dos playtests: a arte de corpo inteiro no meio, como fundo,
    // o nome no alto, atributos e perícias à esquerda, perfil, PV, PD e habilidades à direita.
    // O token (o hexágono) é a imagem que vai para a mesa; a arte de corpo inteiro só aparece aqui.
    // Os ajustes ficam em "Editar a ficha".
    const d = cur();
    const pf = O.PERFIS.find((p) => p.id === d.perfil) || O.PERFIS[0];
    const trained = rows.filter((r) => O.skDie(d, r.key) > 4);
    const shown = S.o2allsk || !trained.length ? rows : trained;
    const mineImg = c.uid === me.id && can; // o arquivo fica com quem enviou: só o dono da ficha troca as imagens
    const dieB = (sz, cls = '', title = '') => h('span', { class: `o2-dieb d${sz} ${cls}`, title: title || 'd' + sz }, dieSvg(sz, sz, '', false));
    const boxes = (key, max, val) => h('div', 'o2-boxes', Array.from({ length: max }, (_, i) => h('button', { class: 'o2-box' + (i < val ? ' on' : ' off'), title: `${key === 'pv' ? 'PV' : 'PD'} ${i + 1}`, onclick: () => save({ [key]: i < val ? i : i + 1 }) })));
    const vbox = (key, label, full, val, max) => h('div', 'o2-sh-v ' + key, h('div', 'o2-sh-vh', h('b', null, label), h('small', null, full), h('span', null, h('em', null, val), `/${max}`)), boxes(key, max, val));
    const habCard = (x, i) => h('div', 'o2-sh-hab',
      h('b', null, x.n),
      x.x ? h('p', null, x.x) : null,
      x.p && can ? hooks.powerBtns(c, x, () => T.renderTab()) : null,
      x.sp ? h('div', 'o2-sh-sp', Array.from({ length: x.sp }, (_, j) => h('button', { class: 'o2-box' + (j < (x.u || 0) ? ' used' : ''), disabled: !can, title: j < (x.u || 0) ? 'Desmarcar' : 'Marcar', onclick: () => { const n = [...d.hab]; n[i] = { ...x, u: j < (x.u || 0) ? j : j + 1 }; save({ hab: n }); } }))) : null);
    // arte do meio: corpo inteiro; sem ela, o token grande; sem nada, a inicial
    const asTok = !d.body, pic = d.body || d.img;
    const art = h('div', 'o2-sh-art' + (!pic ? ' none' : asTok ? ' token' : ' body'));
    const fig = h('div', 'o2-sh-fig');
    if (pic) {
      art.append(fig);
      api.fileUrl(pic, c.uid).then((u) => u && drawFig(fig, u, { name: d.name, token: asTok }));
    } else art.append(h('span', null, (d.name || '?').trim().slice(0, 1).toUpperCase() || '?'));
    const pickBody = () => {
      const f = h('input', { type: 'file', accept: 'image/png,image/webp,image/jpeg,image/gif' });
      f.onchange = async () => {
        const file = f.files?.[0];
        if (!file) return;
        if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) return api.toast('Use uma imagem PNG, WEBP, JPG ou GIF');
        if (file.size > 8 * 1024 * 1024) return api.toast('A imagem passa de 8 MB');
        const id = await api.addFile(file);
        save({ body: id });
        api.toast('Arte de corpo inteiro salva');
        T.renderTab();
      };
      f.click();
    };
    const imgBar = mineImg && h('div', 'o2-sh-imgs rt-row',
      btn('rt-chip', 'image', d.body ? 'Trocar a arte de corpo inteiro' : 'Arte de corpo inteiro (fundo da ficha)', pickBody, 'PNG com fundo transparente fica melhor'),
      d.body ? btn('rt-chip', 'x', 'Tirar', () => { save({ body: '' }); T.renderTab(); }, 'Tirar a arte de corpo inteiro') : null,
      btn('rt-chip', 'image', d.img ? 'Trocar o token da mesa' : 'Token da mesa', () => T.charImageDialog(c), 'A imagem que aparece no mapa (ex.: o hexágono)'),
      d.img ? h('label', { class: 'rt-check', title: 'O token já tem a própria moldura (como o hexágono): a mesa mostra a imagem inteira, sem cortar em círculo' }, h('input', { type: 'checkbox', checked: !!d.tkf, onchange: (e) => save({ tkf: e.target.checked }) }), 'Token com moldura própria') : null);
    head.querySelector('.o2-imgslot')?.replaceWith(...(imgBar ? [imgBar] : []));
    const sheet = h('section', { class: 'o2-sheet p-' + pf.id },
      art,
      h('header', 'o2-sh-top',
        h('input', { class: 'o2-sh-name', value: d.name, placeholder: 'Nome do personagem', maxLength: 60, disabled: !can, onchange: (e) => save({ name: e.target.value }) }),
        h('div', 'o2-sh-sub', h('span', 'o2-sh-pf', pf.n), d.voc ? h('span', null, d.voc) : null, h('span', null, `Nível ${d.lv}`), d.idade ? h('span', null, `${d.idade} anos`) : null, d.player ? h('span', 'muted', d.player) : null)),
      h('div', 'o2-sh-grid',
        h('div', 'o2-sh-left',
          h('div', 'o2-sh-panel',
            h('h4', null, 'Atributos'),
            h('div', 'o2-sh-ats', O.AT.map((a) => h('button', { class: 'o2-sh-at', style: { '--c': a.c }, title: `Teste de ${a.n} (${O.AT_SCALE[d.at[a.id]]})`, onclick: () => hooks.testAttr(inf || null, a.id, T.charById(c.id)) },
              dieB(O.atDie(d, a.id), 'at'), h('span', 'n', h('b', null, a.n), h('small', null, d.atb === a.id ? 'um passo acima (Ímpeto)' : O.AT_SCALE[d.at[a.id]])))))),
          h('div', 'o2-sh-panel grow',
            h('h4', null, 'Perícias', trained.length ? h('button', { class: 'o2-sh-more', onclick: () => { S.o2allsk = !S.o2allsk; T.renderTab(); } }, S.o2allsk ? 'só as treinadas' : 'todas') : null),
            h('div', 'o2-sh-sks', shown.map((r) => h('button', { class: 'o2-sh-sk' + (O.skDie(d, r.key) > 4 ? ' tr' : ''), style: { '--c': O.AT_BY[r.at].c }, title: `${r.base.x} Rolar ${O.AT_BY[r.at].n} + ${r.n}`, onclick: () => rollSk(r.key) },
              h('span', 'n', r.sp ? `${r.base.n} (${r.sp})` : r.n, h('small', null, O.AT_BY[r.at].n)), h('span', 'dd', dieB(O.skDie(d, r.key), 'sk'), h('i', null, '+'), dieB(O.atDie(d, r.at), 'at sm'))))),
            !trained.length ? note('Nenhuma perícia treinada ainda: ajuste os dados em "Editar a ficha".') : null)),
        h('div', 'o2-sh-mid'),
        h('div', 'o2-sh-right',
          h('div', 'o2-sh-panel',
            vbox('pv', 'PV', 'Pontos de vida', d.pv, d.pvMax),
            vbox('pd', 'PD', 'Determinação', d.pd, d.pdMax),
            h('div', 'o2-sh-mini',
              d.arm ? h('span', 'rt-tag', ic('shield'), `Armadura ${d.arm}`) : null,
              d.pavor ? h('span', 'rt-tag bad', `Pavor d${d.pavor}`) : null,
              btn('rt-chip', 'heart-crack', `Lesão DT ${7 + 3 * d.les}`, () => hooks.lesao(T.charById(c.id), inf, 'les'), 'Físico + Vigor'),
              btn('rt-chip', 'brain', `Trauma DT ${7 + 3 * d.tra}`, () => hooks.lesao(T.charById(c.id), inf, 'tra'), 'Emoção + Disciplina'))),
          d.hab.length ? h('div', 'o2-sh-habs', d.hab.map(habCard)) : h('div', 'o2-sh-panel', note('Sem poderes anotados.'))),
      ));
    const rollBar = h('div', 'o2-sh-roll', modPanel(() => T.renderTab(), c));
    const edit = h('details', { class: 'o2-edit', open: !!S.o2edit, ontoggle: (e) => (S.o2edit = e.target.open) }, h('summary', null, ic('pencil'), 'Editar a ficha: perfil, dados, PV, PD, perícias'),
      h('div', 'o2-col', id, h('div', 'o2-cols', ats, vit), sks));
    fill(body, h('div', 'rt-ficha o2-ficha', head, S.o2ready ? readyBox() : null, sheet, rollBar, edit, h('div', 'o2-cols', h('div', 'o2-col', hab, inv, rel), h('div', 'o2-col', marksBox, pess))));
  };

  // ------------------------------------------------------------ livro (resumo das regras)
  const BOOK = [
    ['Testes', [
      'Role o dado do atributo e o dado da perícia juntos e some. Igual ou maior que a DT, passou. A DT padrão é 10; para acertar um ataque, 7.',
      `Dificuldades: ${O.DTS.map(([v, n]) => `${n.toLowerCase()} ${v}`).join(', ')}.`,
      'Atributos (Físico, Mente, Emoção) e perícias vão de d4 a d12. d20 só com ajuda do paranormal.',
      'Rolagem alta (RA) e rolagem baixa (RB): o maior e o menor resultado entre os dados, não o maior dado.',
      'Passos: d4 < d6 < d8 < d10 < d12. No máximo dois aumentos por teste; reduções não têm limite. No RPGzitos o passo vai no dado da perícia (e no do atributo quando a perícia já está no limite).',
      'Bônus numérico: no máximo +2 por teste. Dados bônus: no máximo dois; com quatro dados, somam só três.',
      'Crítico: dois ou mais dados iguais, de valor 6 ou mais, passam sempre. Em ataque e teste estendido, soma também a segunda maior rolagem.',
      'Falha crítica: todos os dados em 1. Falha sempre e traz uma consequência (o Mestre escolhe ou rola d8).',
      'Ajudar: gaste sua ação com uma perícia d6 ou maior. d6/d8 dão um passo a mais no teste do outro; d10/d12, dois.',
      'Teste oposto: cada lado rola; o maior vence. Empate, vence a maior RA.',
      'Teste estendido: some a RA de cada sucesso até a meta (20 curta, 35 média, 50 longa) antes de três falhas. Aberto: cada perícia vale uma vez, para testar ou ajudar. Em grupo, pontos e falhas somam juntos.',
    ]],
    ['Investigação', [
      'O Mestre apresenta os pontos de interesse. Na sua vez, escolha um e investigue ou interaja.',
      'Investigar: diga a perícia e o seu dado nela (ex.: "Intuição d6"). Você recebe, sem rolar, as informações cuja DT é igual ou menor que o seu dado.',
      'Depois, observe (diga outra perícia e receba do mesmo jeito) ou examine (role a perícia: recebe as linhas com DT até o resultado; se nada novo vier, perde 1 PD).',
      'Interagir: uma ação simples (abrir gaveta, tirar o quadro da parede). O Mestre responde ou pede um teste.',
      'Recapitular: conte o que o grupo já sabe e role Intuição (DT 10) para um palpite. Compartilhar: explique uma pista a um aliado, que rola Inspecionar (DT 10) para deduzir algo novo. Cada uma funciona uma vez por cena.',
      `Sobrecarga mental: no fim de cada rodada, dano emocional conforme o ambiente (rodadas 1, 2, 3, 4 e 5 em diante). ${O.OVERLOAD.map((o) => `${o.n}: ${o.d.map((x) => x || '0').join(', ')}`).join('. ')}.`,
      'Compêndio: use as ferramentas na manifestação, compare os sinais com os de cada elemento e escreva o relatório. Alguns sinais servem a mais de um elemento, e anomalias podem enganar.',
      'Rádio modificado: Tecnologia tira os pedaços falsos (6 ou menos, nenhum; 7 a 9, dois; 10 a 12, três; 13 ou mais, todos) e você ordena a frase. Laboratório portátil: 4 a 6 dados em sequência, de d4 até a sua Aptidão (Exatas), com novas rolagens iguais a metade da Mente. Os dois ficam na aba Desafios.',
      `Opressão entre elementos: ${O.OPPRESS.map(([a, b]) => `${a} oprime ${b}`).join(', ')}.`,
    ]],
    ['Perfis, perícias e relações (gamma)', [
      'Perícias do cenário moderno: Carisma no lugar de Persuasão, Inspecionar no lugar de Pesquisa e Intimidar. Fichas antigas são convertidas sozinhas.',
      'Relações de 0 a 3 pontos: neutro, respeito, amizade e grande afeição.',
      'O pecado: algo ruim que o seu personagem fez e que ainda pesa. Só quem tem 3 pontos na sua lista de relações sabe.',
      ...P.POWERS.map((p) => `${p.n} (${O.PERFIS.find((x) => x.id === p.pf).n}${p.voc ? ', vocação' : ''}): ${p.x}`),
      'A edição gratuita do playtest gamma não traz a criação de personagem, a progressão de nível nem os dados das relações. Nesses pontos o app segue os playtests anteriores.',
    ]],
    ['Desafios de acesso', [
      'Destrancar: o Mestre rola uma senha em dados escondidos; você arruma dados com os números que quiser e ele diz "alto", "baixo" ou "exato" para cada um. Tentativas por ação pelo seu Crime (d4 = 1 … d12 = 5). Acabaram as tentativas da fechadura, só na força ou com a chave.',
      'Arrombar: gaste 1 PV, role Atletismo contra a DT do objeto e acumule a RA até a meta.',
      'Alcançar: seguro (duas ações, um teste de Acrobacia no fim; falhou, sofre a RB) ou arriscado (uma ação, DT +3; falhou, sofre a RA).',
      'Escalar: acumule pontos até a meta. Cauteloso: DT da superfície, soma a RB. Rápido: DT +3, soma a RA. Falhou: não avança. Falhou por 3 ou mais: cai e sofre os pontos acumulados. Descer é o mesmo, tirando pontos até 0.',
      'Equilíbrio: role 2d10; diferença de 0 ou 1 mantém o equilíbrio. Seus dados de equilíbrio (d4, metade da Acrobacia) somam a um dos d10 para corrigir.',
      'Sustentar: gaste 1 PV e role Atletismo; a cada rodada que segurar, rola de novo com um passo a menos.',
      'Hack técnico: 4 a 7 dados pela segurança, um por vez, começando no d4 e subindo até a sua Mente se quiser. Cada resultado igual ou maior que o anterior. Tecnologia d6 a d12 deixa rolar de novo 1 a 4 dados. Falhou, tenta na próxima rodada.',
      'Hack social: responda às perguntas sobre o dono da senha. Tentativas pela Intuição (d4 = 1 … d12 = 5).',
      'Na aba Desafios o Mestre abre cada um deles: os dados aparecem para todos e o app faz as contas.',
    ]],
    ['Furtividade', [
      'No começo, cada um faz um teste de esconderijo (Furtividade) e guarda os dados sem somar: são os dados de esconderijo. Crítico dá mais um. Dois no mesmo lugar: um passo a menos para ambos.',
      'Na sua fase, uma ação. Discreta: um passo a menos nos testes. Chamativa: descarta um dado.',
      'Esconder-se: Furtividade DT 10 (+3 por uso seu). Passou, ganha um dos dados rolados; falhou, perde um. Distrair: Enganação contra a Intuição do algoz (+3 por uso na cena), com o mesmo efeito para você ou um aliado. Chamar atenção: passa um dado a um aliado e descarta outro.',
      'Fase do algoz (d10): 1 fala dois números; 2 chega perto de alguém (ficar parado custa 2d6 PD, sair deixa um dado só); 3 a 7 procura todos; 8 e 9 procura um; 10 não procura. Ao procurar, todo dado de esconderijo igual ao que ele rolou sai. Sem dados: encontrado.',
      'Para se esconder de uma criatura, 2d4 rodadas sem ser encontrado costumam bastar.',
    ]],
    ['Perseguição', [
      'Cada rodada tem uma meta de pontos de avanço. Avançar: Atletismo a pé, Acrobacia de skate, Máquinas dirigindo. Passou, ganha a RA; falhou, a RB. DT 7 em terreno propício, 10 comum, 13 adverso, 16 muito adverso.',
      'Cortar caminho: dois passos a menos; se passar, soma as duas maiores. Esforço extra: +1 passo, mas perde d4 PV (2d4 na segunda vez, e assim por diante). Em veículo, um dado 1 ou 2 o deixa ruim.',
      'Fôlego (a pé): dados d6 iguais à metade do Vigor para somar nos testes. Recuperar fôlego: gasta a rodada e volta dois.',
      'Atrapalhar: teste oposto; venceu, as metas desta rodada e das próximas baixam a sua RB (uma vez por cena). Sabotar: avança com um passo a menos e, se vencer a vítima em Luta, ela perde dois passos na rodada.',
      'Carregar outro: um passo a menos, e quem é carregado fica com os seus pontos.',
    ]],
    ['Combate em fases', [
      'Não há iniciativa. Cada rodada tem três fases, e cada um age em uma só (uma ação por rodada):',
      '1. Fase geral: tudo menos atacar. 2. Ataques à distância. 3. Ataques corpo a corpo e manobras.',
      'Dentro de uma fase, as ações acontecem ao mesmo tempo: quem cai na fase ainda resolve a sua ação da mesma fase.',
      'Ações gerais: atrapalhar (oposto a Percepção: o alvo perde um passo até o fim da rodada), defender-se (Acrobacia + d6 oposto a um ataque; contra corpo a corpo pode usar Luta), fintar (Enganação contra Intuição: dois passos no próximo ataque), mirar (+d6 no próximo disparo), preparar, sacar ou guardar, erguer-se, usar habilidade ou item.',
      'Erguer-se e sacar também podem ser ação livre, com um passo a menos no resto da rodada. Trocar de zona acontece no fim da rodada.',
      'Ataque: Físico + Luta (corpo a corpo) ou Pontaria (à distância) contra DT 7. Alcance longo: +3. Cobertura leve: +3.',
      'Dois que se atacam corpo a corpo fazem um teste oposto: o maior acerta.',
      'Dano = RA + bônus da arma. A RD do alvo reduz. Ponto de armadura: gaste 1 para reduzir um dano em 10.',
      'Manobras (contra Acrobacia ou Luta do alvo): agarrar, derrubar, desarmar, empurrar, quebrar. Vencer por 5 ou mais dá um efeito extra. Os botões ficam junto dos ataques, na mesa.',
      `Atacar objetos (DT, RD, PV): ${O.OBJECTS.map(([n, d, r, p]) => `${n} ${d}, ${r}, ${p}`).join('; ')}.`,
    ]],
    ['Condições', O.CONDS.map((c) => `${c.n}: ${c.x}`)],
    ['Equipamento e riqueza', [
      'Carga: você carrega sem penalidade até o seu dado de Físico em espaços. Até o dobro, fica lento. Mais que isso, não dá para carregar.',
      'Item comum ocupa 1 espaço; leve ou consumível, meio; arma de duas mãos ou volumoso, 2; uma pessoa, 5. No máximo dois itens vestidos e dois empunhados.',
      `Riqueza: quantos itens de cada preço (I, II, III…) você tem no começo da missão. ${O.WEALTH.map(([n, ...q]) => `${n}: ${q.map((x) => (x >= 99 ? 'à vontade' : x)).join(', ')}`).join('. ')}. Um espaço de compra serve para um item do mesmo preço ou mais barato. Todos começam em Humilde.`,
      'Arma que você não sabe usar: dois passos a menos.',
      ...O.WEAPON_AB.map((a) => `Arma ${a.n.toLowerCase()}: ${a.x}`),
    ]],
    ['Ferimentos, lesões e traumas', [
      'Chegou a 0 PV (ou sofreu dano com 0 PV): teste de lesão, Físico + Vigor, DT 7 +3 por teste já feito na cena. Crítico: recupera 1 PV. Passou: inconsciente e moribundo. Falhou: lesão (d20 na tabela); quem sobrevive deixa de estar moribundo. Falha crítica: morte.',
      'Moribundo: no fim de cada rodada, novo teste de lesão. Primeiros socorros (Mente + Medicina, DT 7 +3 por uso) estabiliza com 1 PV. No fim da cena, quem está com 0 PV volta a 1.',
      'Chegou a 0 PD: teste de trauma, Emoção + Disciplina, DT 7 +3 por teste na cena. Falhou: trauma (d20 na tabela).',
      'Nas tabelas de lesão e trauma some +1 por patamar acima de iniciante (veterano +1, elite +2, lenda +3).',
      'Dano não letal: se cair por ele, +d6 no teste de lesão e, na tabela, role 2d20 e fique com o melhor.',
    ]],
    ['Medo e relações', [
      'Dado de pavor (d6, sobe um passo a cada novo efeito): role junto em todo teste. Ele não soma: anula, na soma, os dados menores que ele. Se anular todos, falha crítica. Se rolar 1, o medo passa.',
      'Controlar o pavor: 1 PD para baixar um passo. Abraçar o pavor: 5 PD para virar um dado bônus.',
      'Relações (dos playtests anteriores): invoque uma vez por missão descrevendo o sentimento. 1 ponto +d6, 2 pontos +d8, 3 pontos +d12 num teste ligado à pessoa (ou ao ajudá-la). Com 2 ou 3 pontos também dá para motivar (ação: a pessoa recupera 2d4 ou 2d6 PD); com 3, uma ação extra para salvar a pessoa em perigo.',
    ]],
  ];
  hooks.renderLivro = (body) => {
    const q = (S.o2q ||= '');
    const boxes = h('div', 'o2-book');
    const draw = () => {
      const n = O.norm(S.o2q);
      boxes.replaceChildren(...BOOK.map(([t, ps]) => {
        const hit = ps.filter((p) => !n || O.norm(p).includes(n) || O.norm(t).includes(n));
        return hit.length ? h('section', 'o2-card', h('h3', null, t), hit.map((p) => h('p', null, p))) : null;
      }).filter(Boolean), h('section', 'o2-card', h('h3', null, 'Tabelas'),
        h('h4', null, 'Falha crítica (d8)'), h('ol', null, O.FALHAS.map((x) => h('li', null, x))),
        h('h4', null, 'Lesões (d20)'), tbl(O.LESOES), h('h4', null, 'Traumas (d20)'), tbl(O.TRAUMAS)),
      h('p', 'muted', 'Resumo do RPGzitos com palavras nossas, a partir do playtest gamma (v1.0, edição Sobrevivente, com as fichas e o Compêndio) de Ordem Paranormal RPG II e, onde ele não cobre, dos playtests alpha (v1.1) e beta (v1.2). As regras completas e as missões estão nos Arquivos Secretos da Jambô.'));
    };
    const tbl = (rows) => {
      let lo = 1;
      return h('table', 'o2-tbl', rows.map(([max, x]) => {
        const r = h('tr', null, h('td', null, max >= 99 ? `${lo}+` : lo === max ? String(lo) : `${lo}–${max}`), h('td', null, x));
        lo = max + 1;
        return r;
      }));
    };
    draw();
    fill(body, h('div', 'rt-livro o2-livro', h('div', 'rt-row', ic('search'), h('input', { class: 'rt-in grow', type: 'search', value: q, placeholder: 'Buscar nas regras…', oninput: (e) => { S.o2q = e.target.value; draw(); } })), boxes));
  };

  // ------------------------------------------------------------ mestre
  const placeNpc = (m, hidden) => {
    const sc = T.scId();
    const st = T.state();
    const cols = (sc === 'main' ? st.map : api.get(sc)?.map)?.cols || 30;
    const spot = T.findFree(Math.floor(cols / 2), 2, 1, '', sc) || { x: 0, y: 0 };
    const same = T.tokRaw().filter((t) => t.npc?.src === m.n).length;
    api.put({ k: 'rpgk', id: 'rpgk:' + O.rid(12), cp: S.cp, sc, uid: '', ...spot, sz: 1, side: 'e', hid: !!hidden, cond: [],
      npc: { n: same ? `${m.n} ${same + 1}` : m.n, src: m.n, at: m.at, sk: m.sk, pv: m.pv, pvMax: m.pv, pd: m.pd || 0, pdMax: m.pd || 0, rd: m.rd || 0, atk: m.atk, ab: m.ab, ...(m.hab ? { hab: m.hab } : {}), ...(m.fs ? { fs: m.fs, fi: 0 } : {}), ...(m.rdx ? { rdx: m.rdx } : {}) } });
  };
  hooks.renderMestre = (body) => {
    S.reqUi ||= { sk: 'percepcao', df: O.DT, hide: false, to: [], opp: '', oppK: '', atk: 'pl' };
    const st = T.state();
    const saved = Array.isArray(st.o2m) ? st.o2m : [];
    const f = (S.o2f ||= { n: '', at: { fis: 8, men: 4, emo: 4 }, sk: { luta: 6, atletismo: 6 }, pv: 10, pd: 0, rd: 0, atk: [{ n: 'Garras', a: 8, s: 6, m: 1, rg: 'cac' }], ab: '' });
    let hidden = false;
    const form = h('div', 'o2-npcf');
    const drawForm = () => {
      form.replaceChildren(
        h('div', 'o2-grid3', h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: f.n, placeholder: 'Ex.: Cultista, Zumbi de Sangue', oninput: (e) => (f.n = e.target.value) })),
          h('label', 'rt-f', h('span', null, 'PV'), T.stepper(f.pv, (v) => { f.pv = O.clamp(v, 1, 999); drawForm(); })),
          h('label', 'rt-f', h('span', null, 'RD'), T.stepper(f.rd, (v) => { f.rd = O.clamp(v, 0, 50); drawForm(); }))),
        h('div', 'rt-row', O.AT.map((a) => h('label', 'rt-f inline', h('span', null, a.n), dieSel(f.at[a.id], (v) => (f.at[a.id] = v), [4, 6, 8, 10, 12, 20])))),
        h('div', 'rt-fld', h('label', null, 'Perícias que importam'), h('div', 'rt-chips', O.skillRows(setOf()).map((r) => btn('rt-chip' + (f.sk[r.key] ? ' on' : ''), null, `${r.n}${f.sk[r.key] ? ' d' + f.sk[r.key] : ''}`, () => { const v = f.sk[r.key] || 4; const nx = v >= 12 ? 0 : O.stepDie(v, 1); if (nx) f.sk[r.key] = nx; else delete f.sk[r.key]; drawForm(); }, 'Clique para subir o dado; depois de d12 volta para d4')))),
        h('div', 'rt-fld', h('label', null, 'Ataques'), f.atk.map((a, i) => h('div', 'rt-row',
          h('input', { class: 'rt-in', value: a.n, oninput: (e) => (a.n = e.target.value) }),
          h('select', { class: 'rt-sel', onchange: (e) => (a.rg = e.target.value) }, [['cac', 'Corpo a corpo'], ['dist', 'À distância']].map(([v, l]) => h('option', { value: v, selected: a.rg === v }, l))),
          dieSel(a.a, (v) => (a.a = v), [4, 6, 8, 10, 12, 20], 'Dado do atributo'), dieSel(a.s, (v) => (a.s = v), [4, 6, 8, 10, 12, 20], 'Dado da perícia'),
          h('label', 'rt-f inline', h('span', null, 'RA +'), h('input', { class: 'rt-in sm', type: 'number', value: a.m, oninput: (e) => (a.m = O.int(e.target.value)) })),
          btn('rt-ib', 'x', null, () => { f.atk.splice(i, 1); drawForm(); }))),
          btn('rt-btn ghost sm', 'plus', 'Ataque', () => { f.atk.push({ n: 'Ataque', a: f.at.fis, s: f.sk.luta || 6, m: 0, rg: 'cac' }); drawForm(); })),
        h('label', 'rt-f', h('span', null, 'Habilidades e notas'), h('textarea', { class: 'rt-in', rows: 2, placeholder: 'Ex.: Presença aterradora: quem vê sofre 2d6 de dano emocional', oninput: (e) => (f.ab = e.target.value) }, f.ab)),
        h('div', 'rt-row',
          h('label', 'rt-check', h('input', { type: 'checkbox', onchange: (e) => (hidden = e.target.checked) }), 'Entrar escondido'),
          btn('rt-btn primary', 'plus', 'Pôr no mapa', () => { if (!f.n.trim()) return api.toast('Dê um nome'); placeNpc(clone(f), hidden); api.toast('No mapa da cena aberta'); }),
          btn('rt-btn ghost', 'bookmark', 'Guardar na lista', () => { if (!f.n.trim()) return api.toast('Dê um nome'); T.putState({ o2m: [...saved.filter((x) => x.n !== f.n), clone(f)].slice(-60) }); setTimeout(() => T.renderTab(), 40); })));
    };
    const clone = (x) => JSON.parse(JSON.stringify(x));
    drawForm();
    const rollTbl = (name, tbl) => {
      const n = O.die(tbl === O.FALHAS ? 8 : 20);
      T.note(`${name} (${tbl === O.FALHAS ? 'd8' : 'd20'} = ${n}): ${tbl === O.FALHAS ? O.FALHAS[n - 1] : O.tableOf(tbl, n)}`, 'narr');
    };
    fill(body, h('div', 'rt-mestre o2-mestre',
      h('section', 'o2-card', h('h3', null, 'Cenário da campanha'),
        note('Muda a lista de perícias das fichas novas e do "Pedir teste". Cada ficha escolhe o seu, também.'),
        h('div', 'rt-seg', Object.values(O.SETTINGS).map((s) => h('button', { class: setOf() === s.id ? 'on' : '', onclick: () => { T.putState({ o2set: s.id }); setTimeout(() => T.renderTab(), 40); } }, s.n)))),
      h('section', 'o2-card', h('h3', null, 'Fim da cena'), note('Para todos os personagens: as condições somem, quem está com 0 PV volta a 1, as DTs de lesão e trauma voltam para 7, a barra de Ímpeto e os marcadores de análise esvaziam e os poderes de uma vez por cena liberam.'),
        h('div', 'rt-row', btn('rt-btn ghost', 'rotate-ccw', 'Terminar a cena para todos', () => { for (const x of T.chars()) T.putChar(x, O.endScene(x.d)); T.note('Fim da cena.', 'sys'); }))),
      T.sceneSection(),
      h('section', 'o2-card', h('h3', null, 'Pedir teste'), T.reqControls()),
      T.backupSection?.(),
      T.sessionSection(),
      hooks.criaturas().length ? h('section', 'o2-card', h('h3', null, 'Fichas das criaturas'), note('Só você abre. Habilidades, ataques e fases de cada criatura desta campanha.'),
        h('div', 'o2-list', hooks.criaturas().map((t) => h('div', 'rt-mrow', h('button', { class: 'rt-inv-n', onclick: () => T.fichaCriatura(t.id) }, h('b', null, t.npc.n), h('small', null, `PV ${t.npc.pv}/${t.npc.pvMax}${t.npc.rd ? ' · RD ' + t.npc.rd : ''} · ${T.sceneNameOf(t.sc || 'main')}${t.hid ? ' · escondida' : ''}`)), btn('rt-chip', 'scroll', 'Abrir a ficha', () => T.fichaCriatura(t.id)))))) : null,
      h('section', 'o2-card', h('h3', null, 'Criaturas e NPCs'), form,
        saved.length ? h('div', 'o2-list', saved.map((m) => h('div', 'rt-mrow', h('button', { class: 'rt-inv-n', onclick: () => { S.o2f = clone(m); T.renderTab(); } }, h('b', null, m.n), h('small', null, `PV ${m.pv}${m.rd ? ' · RD ' + m.rd : ''} · ${m.atk.map((a) => `${a.n} d${a.a}+d${a.s}${a.m ? '+' + a.m : ''}`).join(', ')}`)),
          btn('rt-chip', 'plus', '1', () => placeNpc(m, false)), btn('rt-chip', 'plus', '3', () => { for (let i = 0; i < 3; i++) placeNpc(m, false); }),
          btn('rt-ib', 'x', null, () => { T.putState({ o2m: saved.filter((x) => x !== m) }); setTimeout(() => T.renderTab(), 40); }, 'Tirar da lista')))) : note('As criaturas que você guardar ficam aqui para pôr no mapa de novo.')),
      h('section', 'o2-card', h('h3', null, 'Tabelas'),
        h('div', 'rt-row', btn('rt-btn ghost', 'dices', 'Falha crítica (d8)', () => rollTbl('Falha crítica', O.FALHAS)), btn('rt-btn ghost', 'dices', 'Lesão (d20)', () => rollTbl('Lesão', O.LESOES)), btn('rt-btn ghost', 'dices', 'Trauma (d20)', () => rollTbl('Trauma', O.TRAUMAS))),
        h('div', 'rt-row', btn('rt-btn ghost', 'dices', 'Equilíbrio (2d10)', () => { const a = O.die(10), b = O.die(10); T.note(`Equilíbrio: ${a} e ${b} — ${Math.abs(a - b) <= 1 ? 'se equilibra' : 'começa a cair (diferença ' + Math.abs(a - b) + ')'}`, 'narr'); }),
          btn('rt-btn ghost', 'lock', 'Senha de fechadura (3d6)', () => { const s = [O.die(6), O.die(6), O.die(6)]; S.local.push({ k: 'rpgr', id: 'rpgr:local' + O.rid(6), ts: Date.now(), uid: me.id, secret: true, d: { t: 'note', who: 'Mestre', text: `Senha da fechadura (só você vê): ${s.join('-')}` } }); api.toast('Senha nas suas rolagens (só você vê)'); T.renderTab(); }))),
    ));
  };

  installCriatura(T, hooks, { npcTest, setOf });
  installPoderes(T, hooks, { test, mod, note });
  const mec = installMec(T, hooks, { test, gm, note, setOf });
  installCompendio(T, hooks, { gm, note });
  const mecRecs = hooks.onRecs;
  hooks.onRecs = (kinds) => { mecRecs?.(kinds); hooks.adjustRecs(kinds); };
  return hooks;
}
