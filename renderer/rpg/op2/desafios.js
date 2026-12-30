// Ordem 2: desafios do playtest gamma que faltavam. Furtividade com dados de esconderijo e fase do algoz, teste
// estendido (sozinho ou em grupo), hack técnico, laboratório portátil, hack social e rádio modificado.
// Seguem o mesmo desenho de mec.js: o quadro é recalculado a partir dos registros (d.ch), sem ninguém além do
// Mestre escrever no estado. O que é segredo (respostas, frase do rádio) fica só no aparelho do Mestre.
// Os textos são resumos com palavras nossas.
import * as O from './rules.js';
import { OUT_ACTS } from './outra.js';

export const TYPES2 = [
  { id: 'esc', n: 'Furtividade', ic: 'eye', x: 'Esconder-se de um algoz. Cada um faz um teste de esconderijo e guarda os dados, sem somar. Na fase do algoz, ele procura: todo dado de esconderijo igual ao que ele rolou é descartado. Ficou sem dados, foi encontrado.' },
  { id: 'ext', n: 'Teste estendido', ic: 'activity', x: 'Uma tarefa longa, em vários testes. Quem passa soma a rolagem alta (no crítico, as duas mais altas) até a meta. O grupo soma os pontos e as falhas juntos: com três falhas, a tarefa fracassa.' },
  { id: 'hack', n: 'Hack técnico', ic: 'screen-share', x: 'Role um dado por vez, começando no d4. Cada resultado precisa ser igual ou maior que o anterior. Antes de cada rolagem dá para aumentar o dado, até o seu dado de Mente. A Tecnologia deixa rolar alguns dados de novo.' },
  { id: 'lab', n: 'Laboratório portátil', ic: 'sparkles', x: 'Como o hack, mas o dado sobe sozinho um passo por rolagem, até a sua Aptidão (Exatas). Você pode rolar de novo tantos dados quanto metade da sua Mente.' },
  { id: 'soc', n: 'Hack social', ic: 'brain', x: 'Adivinhar a senha pelo que se sabe do dono. Responda às perguntas; a Intuição define quantas tentativas você tem. Esgotou, só outra pessoa pode tentar.' },
  { id: 'radio', n: 'Rádio modificado', ic: 'audio-lines', x: 'O rádio capta pedaços de uma frase, alguns falsos. Um teste de Tecnologia tira os falsos (7: dois; 10: três; 13: todos). Depois, monte a frase na ordem certa.' },
];
const sorted = (recs) => [...recs].sort((a, b) => (a.ts || 0) - (b.ts || 0) || String(a.id).localeCompare(String(b.id)));
export const gainOf = (t) => t.ra + (t.crit === 'crit' ? t.second || 0 : 0);

// ---------------------------------------------------------- furtividade
// tabela do algoz (d10): quem ele procura e com quais dados. big = maior dado de esconderijo do alvo
export function algozPlan(n, per, big = 0) {
  const p = (steps, dice) => Array(dice).fill(O.stepDie(per, steps));
  if (n === 3) return { all: true, dice: p(2, 1) };
  if (n === 4) return { all: true, dice: p(1, 2) };
  if (n === 5) return { all: true, dice: p(0, 3) };
  if (n === 6) return { all: true, dice: p(1, 1) };
  if (n === 7) return { all: true, dice: p(0, 2) };
  if (n === 8) return { all: false, dice: big >= 12 ? p(3, 1) : big === 10 ? p(2, 2) : p(1, 3) };
  if (n === 9) return { all: false, dice: big >= 12 ? p(2, 1) : big === 10 ? p(1, 2) : p(0, 3) };
  return { all: false, dice: [] };
}
export const ALGOZ = ['', 'fala dois números: quem tem um deles nos dados de esconderijo descarta', 'chega muito perto de alguém', 'procura todos, com dois passos a mais', 'procura todos, com um passo a mais e dois dados', 'procura todos, com três dados', 'procura todos, com um passo a mais', 'procura todos, com dois dados', 'procura alguém com muita atenção', 'procura alguém', 'para por um momento e não procura'];
// o melhor dado para guardar: um número que a pessoa ainda não tem e, entre eles, o mais alto (mais difícil de o algoz tirar)
const bestDie = (rolled, held) => [...rolled].sort((a, b) => held.some((x) => x.v === a.v) - held.some((x) => x.v === b.v) || b.v - a.v)[0];
// o dado que menos faz falta: um número repetido ou, sem repetidos, o mais baixo
const worstIdx = (held) => {
  let k = 0;
  const dup = (i) => held.some((x, j) => j !== i && x.v === held[i].v);
  held.forEach((x, i) => { if (dup(i) - dup(k) > 0 || (dup(i) === dup(k) && x.v < held[k].v)) k = i; });
  return k;
};
export function calcEsc(ch, recs) {
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { dice: [], on: false, found: false, uses: 0, near: 0, acted: {}, wait: {}, lost: [] };
  const alg = {};
  const clean = {};
  let dist = 0;
  const upd = (p) => { p.found = p.on && !p.dice.length; };
  const drop = (p) => { if (p.dice.length) p.lost = p.dice.splice(worstIdx(p.dice), 1); };
  const settle = (rd) => { if (alg[rd]) clean[rd] = !Object.values(P).some((p) => p.found || p.near === rd); };
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    const rd = O.int(c.rd, 1);
    if (c.act === 'alg') {
      if (alg[rd]) continue;
      const a = (alg[rd] = { n: O.int(r.d.n), dice: r.d.dice || [], nums: r.d.nums || [], to: c.to || '' });
      const hit = a.n === 1 ? a.nums : a.dice.map((x) => x.v);
      for (const [cid, p] of Object.entries(P)) {
        if (!p.on || p.found || (a.to && a.to !== cid)) continue;
        if (a.n === 2) { p.near = rd; continue; }
        p.lost = p.dice.filter((x) => hit.includes(x.v));
        p.dice = p.dice.filter((x) => !hit.includes(x.v));
        upd(p);
      }
      settle(rd);
      continue;
    }
    const p = P[c.cid];
    if (!p) continue;
    if (c.act === 'stay' || c.act === 'leave') {
      if (!p.near) continue;
      if (c.act === 'leave') { const keep = bestDie(p.dice, []); p.dice = p.dice.length > 1 && keep ? [keep] : []; }
      const at = p.near;
      p.near = 0;
      upd(p);
      settle(at);
      continue;
    }
    const roll = (r.d.r?.dice || []).filter((x) => x.keep !== false).map((x) => ({ s: x.s, v: x.v }));
    if (c.act === 'start') {
      if (p.on || !roll.length) continue;
      p.on = true;
      p.dice = roll;
      if (r.d.xd) p.dice.push({ s: O.int(r.d.xd.s, 6), v: O.int(r.d.xd.v, 1) });
      continue;
    }
    if (OUT_ACTS.includes(c.act)) { if (c.pass && p.on) p.acted[rd] ||= 'out'; continue; } // outra ação: só passa o turno
    if (c.act === 'wait') { p.wait[rd] = true; continue; }
    // depois do algoz a rodada está fechada, menos para o Vigilante (late), que escolhe quando agir
    if (!p.on || p.acted[rd] || p.near || (alg[rd] && !c.late)) continue;
    p.acted[rd] = c.act;
    if (c.act === 'hide' || c.act === 'dist') {
      if (c.act === 'hide') p.uses++; else dist++;
      const q = c.act === 'dist' && P[c.to]?.on ? P[c.to] : p;
      if (r.d.r?.ok && roll.length) q.dice.push(bestDie(roll, q.dice));
      else drop(p);
      upd(q);
    } else if (c.act === 'give') {
      const q = P[c.to];
      if (q?.on && q !== p && p.dice.length) {
        const d = bestDie(p.dice, q.dice);
        p.dice.splice(p.dice.indexOf(d), 1);
        q.dice.push(d);
        drop(p);
        upd(q);
      }
    } else if (c.act === 'loud') drop(p);
    upd(p);
    if (alg[rd] && p.found) clean[rd] = false; // agiu depois do algoz e ficou sem dados: a rodada deixa de contar
  }
  return { P, alg, dist, clean: Object.values(clean).filter(Boolean).length };
}

// ---------------------------------------------------------- teste estendido
// rep: caçada em rodadas (missão pronta): as perícias podem repetir e as falhas não encerram a tarefa
export function calcExt(ch, recs) {
  const X = { pts: 0, fails: 0, used: {}, help: {}, hist: [], st: '' };
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    if (X.st || !(ch.cids || []).includes(c.cid)) continue;
    if (ch.open && !ch.rep) { if (!c.key || X.used[c.key]) continue; X.used[c.key] = c.cid; }
    if (c.act === 'help') {
      X.help[c.to] = (X.help[c.to] || 0) + O.clamp(O.int(c.n), 0, 2);
      X.hist.push({ cid: c.cid, key: c.key, help: O.int(c.n), to: c.to });
    } else if (c.act === 'try' && r.d.r) {
      const ok = !!r.d.r.ok;
      const v = ok ? gainOf(r.d.r) : 0;
      delete X.help[c.cid];
      X.pts += v;
      if (!ok) X.fails++;
      X.hist.push({ cid: c.cid, key: c.key, ok, v });
      if (X.pts >= (ch.mp || 20)) X.st = 'done';
      else if (!ch.rep && X.fails >= (ch.fail || 3)) X.st = 'fail';
    }
  }
  return X;
}

// ---------------------------------------------------------- sequência de dados (hack técnico e laboratório)
export const rerollsOf = (ty, d) => (ty === 'lab' ? { 4: 2, 6: 3, 8: 4, 10: 5, 12: 6, 20: 6 }[d] || 2 : { 4: 0, 6: 1, 8: 2, 10: 3, 12: 4, 20: 4 }[d] || 0);
export const labDie = (i, max) => Math.min(O.STEPS[Math.min(i, 4)], max);
export function calcSeq(ch, recs, rerollOf = () => 0) {
  const P = {};
  const fresh = (cid) => ({ seq: [], left: rerollOf(cid), bad: null, st: '', at: 0 });
  for (const cid of ch.cids || []) P[cid] = { ...fresh(cid), tries: 0 };
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    let p = P[c.cid];
    if (!p || c.act !== 'sd' || p.st === 'done') continue;
    const rd = O.int(c.rd, 1);
    if (p.st === 'fail') { if (rd <= p.at) continue; Object.assign(p, fresh(c.cid)); }
    const x = { s: O.int(r.d.s, 4), v: O.int(r.d.v, 1) };
    if (c.re) {
      if (!p.left || (!p.bad && !p.seq.length)) continue;
      p.left--;
      if (!p.bad) p.seq.pop();
    } else if (p.bad) continue;
    p.bad = null;
    if (!p.seq.length || x.v >= p.seq.at(-1).v) p.seq.push(x); else p.bad = x;
    if (p.seq.length >= (ch.n || 4)) p.st = 'done';
    else if (p.bad && !p.left) { p.st = 'fail'; p.at = rd; p.tries++; }
  }
  return { P };
}

// ---------------------------------------------------------- hack social e rádio: perguntas do jogador, respostas do Mestre
export const triesSoc = (intu) => ({ 4: 1, 6: 2, 8: 3, 10: 4, 12: 5, 20: 5 })[intu] || 1;
export const sameText = (a, b) => { const k = (s) => O.norm(s).replace(/[^a-z0-9]+/g, ' ').trim(); return !!k(a) && String(b).split('/').some((x) => k(x) === k(a)); };
export function calcSoc(ch, recs) {
  const ans = {};
  for (const r of sorted(recs)) if (r.d.ch.act === 'ans' && r.d.ch.to && Array.isArray(r.d.a)) ans[r.d.ch.to] = r.d.a; // a última resposta do Mestre vale
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { used: 0, wait: false };
  const gs = [];
  let open = false;
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    if (c.act !== 'guess' || !Array.isArray(r.d.g) || !P[c.cid] || open) continue;
    const a = ans[r.id] || null;
    P[c.cid].used++;
    P[c.cid].wait = !a;
    gs.push({ id: r.id, cid: c.cid, who: r.d.who, g: r.d.g, a });
    if (a && a.length && a.every(Boolean)) open = true;
  }
  return { P, gs, open };
}
export const radioCut = (total) => (total >= 13 ? 99 : total >= 10 ? 3 : total >= 7 ? 2 : 0);
export function calcRadio(ch, recs) {
  const by = {};
  for (const r of sorted(recs)) if (r.d.ch.act === 'ans' && r.d.ch.to) by[r.d.ch.to] ||= r.d;
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { sets: null, scan: '', tries: [], ok: false };
  let text = '';
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    const p = P[c.cid];
    if (!p) continue;
    if (c.act === 'scan' && !p.scan) { p.scan = r.id; p.sets = Array.isArray(by[r.id]?.sets) ? by[r.id].sets.map(String) : null; }
    if (c.act === 'ord' && Array.isArray(r.d.g)) {
      const a = by[r.id];
      p.tries.push({ id: r.id, g: r.d.g.map(String), ok: a ? !!a.hit : null });
      if (a?.hit) { p.ok = true; text = r.d.g.join(' '); }
    }
  }
  return { P, open: !!text, text };
}
const shuffle = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = O.die(i + 1) - 1; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const cutSets = (sec, total) => shuffle([...sec.sets, ...shuffle(sec.fake).slice(Math.min(sec.fake.length, radioCut(total)))]);

// ---------------------------------------------------------- tela
export function installDesafios(T, kit) {
  const { h, api, S, ic, btn } = T;
  const { gm, note, chars, canAct, chTest, logX, updCh, recsOf, hurt, cur, bigDie, dieBtn, pips, bar, stTag, lane, acts, roundBtn, isVig, waitBtn, markVig, nextRound, turn, escolha } = kit;
  const nm = (cid) => T.charById(cid)?.d.name || 'Sem nome';
  const sel = (title, val, opts, on) => h('select', { class: 'rt-sel', title, onchange: (e) => on(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(val) === String(v) }, l)));

  // segredo do Mestre (respostas e frase), só neste aparelho
  const secKey = (ch) => `rpgz.o2sec.${S.cp}.${ch.id}`;
  const getSec = (ch) => { try { return JSON.parse(localStorage.getItem(secKey(ch)) || 'null'); } catch { return null; } };
  const setSec = (ch, v) => { try { localStorage.setItem(secKey(ch), JSON.stringify(v)); } catch { /* sem armazenamento: o Mestre confere à mão */ } };
  const done = (S.o2ans ||= new Set());
  const reply = (ch, to, cid, text, more) => T.log({ t: 'o2x', who: 'Mestre', text, ...more, ch: { id: ch.id, v: O.int(ch.v), rd: O.int(ch.rd, 1), act: 'ans', to, cid } });
  function answer(ch) {
    const sec = getSec(ch);
    if (!sec) return;
    const recs = recsOf(ch);
    if (ch.ty === 'soc') {
      for (const x of calcSoc(ch, recs).gs) {
        if (x.a || done.has(x.id)) continue;
        done.add(x.id);
        const a = ch.qs.map((_, i) => (sameText(x.g[i] || '', sec.as[i] || '') ? 1 : 0));
        reply(ch, x.id, x.cid, `${x.who}: ${a.filter(Boolean).length} de ${a.length} certas`, { a });
      }
    } else if (ch.ty === 'radio') {
      const R = calcRadio(ch, recs);
      for (const [cid, p] of Object.entries(R.P)) {
        if (p.scan && !p.sets && !done.has(p.scan)) {
          done.add(p.scan);
          const total = O.int(recs.find((r) => r.id === p.scan)?.d.r?.total);
          reply(ch, p.scan, cid, `o rádio de ${nm(cid)} capta pedaços de uma transmissão`, { sets: cutSets(sec, total) });
        }
        for (const t of p.tries) {
          if (t.ok !== null || done.has(t.id)) continue;
          done.add(t.id);
          const hit = sameText(t.g.join(' '), sec.sets.join(' '));
          reply(ch, t.id, cid, hit ? `${nm(cid)} montou a mensagem: "${sec.sets.join(' ')}"` : `a ordem de ${nm(cid)} não faz sentido`, { hit: hit ? 1 : 0 });
        }
      }
    }
  }

  // ------------------------------------------------ furtividade
  function boardEsc(ch) {
    const R = calcEsc(ch, recsOf(ch));
    const rd = O.int(ch.rd, 1) || 1;
    const a = R.alg[rd];
    const list = chars(ch);
    const hidden = list.filter((c) => R.P[c.id].on && !R.P[c.id].found);
    const waiting = list.filter((c) => R.P[c.id].near);
    const goal = ch.goal || 5;
    // Vigilantes que ainda não usaram a ação e podem agir mesmo depois do algoz
    const late = a && !ch.done ? list.filter((c) => isVig(c) && R.P[c.id].on && !R.P[c.id].near && !R.P[c.id].acted[rd]) : [];
    const pend = (S.o2al ||= {});
    const pickNear = (l) => l[O.die(l.length) - 1];
    const finish = (n, more, to, text) => logX(ch, null, 'alg', `Fase do algoz: ${n}. Ele ${text}`, { n, ...more }, to ? { to: to.id } : {});
    const run = () => {
      const n = O.die(10);
      if (n === 1) { pend[ch.id] = { rd, a: 4, b: 6 }; return T.renderTab(); }
      if (n === 10 || !hidden.length) return finish(n === 10 ? n : 10, {}, null, ALGOZ[10]);
      const to = [2, 8, 9].includes(n) ? pickNear(hidden) : null;
      if (n === 2) return finish(n, {}, to, `chega muito perto de ${to.d.name}: ficar parado (−2d6 PD) ou sair de perto (fica com um dado só)?`);
      const plan = algozPlan(n, ch.per || 8, to ? Math.max(0, ...R.P[to.id].dice.map((x) => x.s)) : 0);
      const dice = plan.dice.map((s) => ({ s, v: O.die(s) }));
      finish(n, { dice }, to, `${to ? ALGOZ[n].replace('alguém', to.d.name) : ALGOZ[n]}: ${dice.map((x) => x.v).join(', ')}`);
    };
    const q = pend[ch.id]?.rd === rd && !a ? pend[ch.id] : null;
    const numIn = (k) => h('input', { class: 'rt-in sm', type: 'number', min: 1, max: 12, value: q[k], onchange: (e) => (q[k] = O.clamp(O.int(e.target.value, 1), 1, 20)) });
    const eye = h('div', 'o2-eye',
      h('div', 'o2-eye-h', ic('eye'), h('b', null, 'O algoz'), h('span', 'muted', `Rodada ${rd} · Percepção d${ch.per || 8}`)),
      a ? h('div', 'o2-eye-d', bigDie(a.n, 10, 'gm', 'Dado da tabela de ações'), h('div', 'o2-algx', h('span', null, `Ele ${a.to && a.n > 2 ? ALGOZ[a.n].replace('alguém', nm(a.to)) : a.n === 2 ? `chega muito perto de ${nm(a.to)}` : ALGOZ[a.n]}.`), h('div', 'o2-dicerow', a.n === 1 ? a.nums.map((v) => bigDie(v, 0, 'gm')) : a.dice.map((x) => bigDie(x.v, x.s, 'gm'))))) : h('div', 'o2-eye-d', h('span', 'muted', q ? 'Ele tirou 1: escolha dois números.' : 'Ainda é a fase dos personagens.')),
      h('div', 'o2-prog', pips(Math.min(R.clean, goal), goal), h('small', 'muted', R.clean >= goal ? 'O algoz desistiu: a cena acabou.' : `rodadas sem ninguém encontrado: ${R.clean}/${goal}`)),
      gm() && !ch.done && acts(
        !a && !q && btn('rt-btn danger', 'dices', 'Fase do algoz (d10)', run, 'Rola na tabela de ações do algoz e aplica o resultado'),
        q && h('span', 'o2-acts', numIn('a'), numIn('b'), btn('rt-btn danger sm', 'check', 'Falar os números', () => { const nums = [O.int(q.a), O.int(q.b)]; delete pend[ch.id]; finish(1, { nums }, null, `fala dois números: ${nums.join(' e ')}`); })),
        a && !waiting.length && btn('rt-btn primary', 'arrow-right', 'Próxima rodada', () => nextRound(late, () => updCh(ch.id, { rd: rd + 1 }))),
        waiting.length ? h('small', 'muted', `Esperando ${waiting.map((c) => c.d.name).join(', ')} decidir.`) : null));
    const lanes = list.map((c) => {
      const p = R.P[c.id];
      const d0 = cur(c).d;
      const o = ((S.o2eo ||= {})[ch.id + c.id] ||= { to: '' });
      const free = canAct(c) && !ch.done;
      const vig = isVig(c);
      const now = p.on && !p.near && !p.acted[rd] && (!a || vig);
      const act = free && now;
      const lt = a ? { late: 1 } : {};
      const waits = vig && now && !a && !!p.wait[rd];
      const dtH = (ch.dt || 10) + 3 * p.uses;
      const allies = list.filter((x) => x.id !== c.id && R.P[x.id].on);
      if (!allies.some((x) => x.id === o.to)) o.to = '';
      const names = { hide: 'procurou outro esconderijo', dist: 'distraiu o algoz', give: 'chamou atenção', loud: 'ação chamativa', soft: 'ação discreta', pass: 'preferiu não agir', out: 'fez outra ação' };
      return markVig(lane(c, p.found ? stTag('Encontrado!', 'bad') : p.near ? stTag('O algoz está ao lado', 'bad') : waits ? stTag('Aguardando o Mestre', '') : p.on ? stTag('Escondido', 'ok') : null,
        h('div', 'o2-lane-b', h('div', 'o2-dicerow', p.dice.map((x) => bigDie(x.v, x.s)), a && !p.near ? p.lost.map((x) => bigDie(x.v, x.s, 'out', 'descartado')) : null, !p.dice.length && !(a && p.lost.length) ? h('span', 'muted', p.on ? 'sem dados de esconderijo' : 'ainda não se escondeu') : null),
          p.acted[rd] ? h('small', 'muted', `Nesta rodada: ${names[p.acted[rd]] || 'agiu'}.`) : null),
        free && !p.on && acts(btn('rt-btn primary sm', 'dices', `Teste de esconderijo (d${O.atDie(d0, 'fis')}+d${O.skDie(d0, 'furtividade')})`, () => chTest(ch, c, 'start', 'furtividade', 0, { label: `${ch.nm}: esconderijo`, after: (d) => {
          if (d.r.crit !== 'crit') return;
          const top = Math.max(...d.r.dice.map((x) => x.s));
          d.xd = { s: top, v: O.die(top) };
          d.notes = [...(d.notes || []), `crítico: mais um dado de esconderijo (d${top}: ${d.xd.v})`];
        } }), 'Os dados não somam: cada um vira um dado de esconderijo. Dois no mesmo lugar: um passo a menos para os dois')),
        free && p.near ? acts(
          btn('rt-btn danger sm', 'pause', 'Ficar parado (−2d6 PD)', () => { const n = O.die(6) + O.die(6); hurt(c, n, 'aflição ao lado do algoz', 'pd'); logX(ch, c, 'stay', `fica parado e perde ${n} PD`); }, 'Se a Presença Perturbadora da criatura for maior, o Mestre ajusta'),
          btn('rt-btn ghost sm', 'arrow-right', p.dice.length > 1 ? 'Sair de perto (fica com um dado)' : 'Sair de perto (será encontrado)', () => logX(ch, c, 'leave', 'sai de perto do algoz'))) : null,
        act && turn(
          btn('rt-btn primary sm', 'eye-off', `Esconder-se (DT ${dtH})`, () => chTest(ch, c, 'hide', 'furtividade', dtH, { chMore: lt }), 'Passou: ganha um dos dados rolados. Falhou: perde um dado. A DT sobe 3 a cada uso'),
          btn('rt-btn ghost sm', 'sparkles', `Distrair${R.dist ? ` (+${3 * R.dist} na DT)` : ''}`, () => {
            const op = O.rollTest({ at: ch.emo || 6, sk: ch.intu || 6, dt: 0 });
            chTest(ch, c, 'dist', 'enganacao', op.total + 3 * R.dist, { label: `${ch.nm}: distrair`, chMore: { to: o.to || c.id, ...lt }, after: (d) => { d.notes = [...(d.notes || []), `Intuição do algoz: ${op.total}${R.dist ? ` + ${3 * R.dist}` : ''}`]; } });
          }, 'Enganação contra a Intuição do algoz. Venceu: um dado rolado vira esconderijo seu ou do aliado escolhido. Perdeu: descarta um dado'),
          !p.found && allies.length ? btn('rt-btn ghost sm', 'bell-ring', 'Chamar atenção', () => { if (!o.to) return api.toast('Escolha o aliado que recebe o dado'); logX(ch, c, 'give', `chama atenção para proteger ${nm(o.to)}`, {}, { to: o.to, ...lt }); }, 'Um dado seu vai para o aliado escolhido e você descarta outro') : null,
          allies.length ? sel('Quem recebe o dado', o.to, [['', 'Aliado…'], ...allies.map((x) => [x.id, x.d.name || 'Sem nome'])], (v) => (o.to = v)) : null,
          btn('rt-btn ghost sm', 'pause', 'Ação discreta', () => logX(ch, c, 'soft', 'faz uma ação discreta (um passo a menos nos testes desta rodada)', {}, lt), 'Qualquer outra ação feita com cuidado: um passo a menos nos testes da rodada'),
          !p.found && btn('rt-btn ghost sm', 'flame', 'Ação chamativa', () => logX(ch, c, 'loud', 'faz uma ação chamativa e perde um dado de esconderijo', {}, lt), 'Correr, gritar, atacar: descarta um dado'),
          vig && !a && !waits && waitBtn(ch, c),
          vig && a && btn('rt-btn ghost sm', 'x', 'Não agir', () => logX(ch, c, 'pass', 'prefere não agir nesta rodada', {}, lt), 'Encerra a sua vez nesta rodada'))),
      waits ? 'wait' : vig && now && a && !ch.done ? 'late' : '');
    });
    return [eye, h('div', 'o2-lanes', lanes)];
  }

  // ------------------------------------------------ teste estendido
  function boardExt(ch) {
    const X = calcExt(ch, recsOf(ch));
    const dt = ch.dt || 10;
    const fail = ch.fail || 3;
    const list = chars(ch);
    const keys = O.skillRows(kit.setOf());
    const head = h('div', 'o2-track',
      h('div', 'o2-track-h', h('b', null, X.st === 'done' ? 'Tarefa concluída!' : X.st === 'fail' ? 'A tarefa fracassou' : `Meta: ${ch.mp || 20} pontos`), h('span', 'muted', `DT ${dt} · ${ch.rep ? 'qualquer perícia, e pode repetir' : ch.open ? 'cada perícia vale uma vez, para testar ou ajudar' : O.skillName(ch.sk)}`)),
      bar(X.pts, ch.mp || 20, 'run'),
      h('div', 'o2-prog', ch.rep ? null : pips(X.fails, fail, 'bad'), h('small', 'muted', ch.rep ? `falhas até aqui: ${X.fails}` : `falhas ${X.fails}/${fail}`)),
      h('div', 'o2-hits', X.hist.slice(-14).map((x) => h('span', { class: 'o2-hit ' + (x.help ? 'help' : x.ok ? 'ok' : 'bad') }, `${nm(x.cid)} · ${O.skillName(x.key)} ${x.help ? `ajuda ${nm(x.to)}` : x.ok ? '+' + x.v : 'falhou'}`))));
    const lanes = list.map((c) => {
      const d0 = cur(c).d;
      const o = ((S.o2xo ||= {})[ch.id + c.id] ||= { key: '', to: '' });
      const free = keys.filter((k) => !ch.open || ch.rep || !X.used[k.key]).sort((x, y) => O.skDie(d0, y.key) - O.skDie(d0, x.key));
      if (!ch.open) o.key = ch.sk; else if (!free.some((k) => k.key === o.key)) o.key = free[0]?.key || '';
      const others = list.filter((x) => x.id !== c.id);
      const sk = O.skDie(d0, o.key);
      const n = sk >= 10 ? 2 : sk >= 6 ? 1 : 0;
      const help = Math.min(2, X.help[c.id] || 0);
      return lane(c, help ? stTag(`Ajuda: +${help} passo${help > 1 ? 's' : ''}`, 'ok') : null,
        canAct(c) && !X.st && !ch.done && o.key ? h('div', 'o2-lane-b',
          ch.open ? sel('Perícia', o.key, free.map((k) => [k.key, `${k.n} d${O.skDie(d0, k.key)}`]), (v) => { o.key = v; T.renderTab(); }) : null,
          escolha({ main: 1, k: 'RA', t: `Testar ${O.skillName(o.key)}`, dt: `DT ${dt}`, ok: 'soma a RA (crítico: as duas maiores)', no: ch.rep ? 'não soma nada' : 'conta uma falha', on: () => chTest(ch, c, 'try', o.key, dt, { steps: help, chMore: { key: o.key } }) }),
          turn(
            others.length && n ? btn('rt-btn ghost sm', 'users', 'Ajudar', () => { if (!o.to) return api.toast('Escolha quem você ajuda'); logX(ch, c, 'help', `ajuda ${nm(o.to)} com ${O.skillName(o.key)}: +${n} passo${n > 1 ? 's' : ''}`, {}, { key: o.key, to: o.to, n }); }, `${O.skillName(o.key)} d${sk}: +${n} passo${n > 1 ? 's' : ''} no próximo teste de quem recebe`) : null,
            others.length && n ? sel('Quem você ajuda', o.to, [['', 'Quem…'], ...others.map((x) => [x.id, x.d.name || 'Sem nome'])], (v) => (o.to = v)) : null)) : null);
    });
    return [head, h('div', 'o2-lanes', lanes)];
  }

  // ------------------------------------------------ hack técnico e laboratório
  function boardSeq(ch) {
    const lab = ch.ty === 'lab';
    const R = calcSeq(ch, recsOf(ch), (cid) => { const d = T.charById(cid)?.d; return d ? rerollsOf(ch.ty, lab ? O.atDie(d, 'men') : O.skDie(d, 'tecnologia')) : 0; });
    const rd = O.int(ch.rd, 1) || 1;
    const n = ch.n || 4;
    const open = Object.values(R.P).some((p) => p.st === 'done');
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id];
      const d0 = cur(c).d;
      const max = Math.min(12, lab ? O.skDie(d0, 'aptidao:exatas') : O.atDie(d0, 'men'));
      const again = p.st === 'fail' && rd > p.at;
      const seq = again ? [] : p.seq;
      const last = seq.at(-1);
      const can = canAct(c) && !ch.done && !open && (p.st !== 'fail' || again);
      const roll = (s, re) => { const v = O.die(s); logX(ch, c, 'sd', `${re ? 'rola de novo o' : 'rola'} d${s}: ${v}`, { s, v, dice: [{ s, v }] }, re ? { re: 1 } : {}); };
      const sizes = lab ? [labDie(seq.length, max)] : !seq.length ? [4] : O.STEPS.filter((s) => s >= last.s && s <= Math.max(max, last.s));
      return lane(c, p.st === 'done' ? stTag(lab ? 'Análise pronta!' : 'Invadiu!', 'ok') : p.st === 'fail' && !again ? stTag('Falhou nesta rodada', 'bad') : null,
        h('div', 'o2-lane-b',
          h('div', 'o2-dicerow o2-seq', Array.from({ length: n }, (_, i) => (seq[i] ? bigDie(seq[i].v, seq[i].s) : i === seq.length && p.bad && !again ? bigDie(p.bad.v, p.bad.s, 'out', 'menor que o anterior') : bigDie('?', lab ? labDie(i, max) : 0, 'wait')))),
          h('small', 'muted', `Pode rolar de novo: ${again ? rerollsOf(ch.ty, lab ? O.atDie(d0, 'men') : O.skDie(d0, 'tecnologia')) : p.left} · dado máximo d${max}`)),
        can && acts(
          (!p.bad || again) && sizes.map((s, i) => dieBtn('rt-btn sm ' + (i ? 'ghost' : 'primary'), s, `Rolar d${s}${last && !again ? ` (${last.v} ou mais)` : ''}`, () => roll(s))),
          !again && p.left > 0 && p.bad ? dieBtn('rt-btn primary sm', p.bad.s, `Rolar de novo o d${p.bad.s}`, () => roll(p.bad.s, true)) : null,
          !again && p.left > 0 && !p.bad && last ? btn('rt-btn ghost sm', 'rotate-ccw', `Trocar o ${last.v}`, () => roll(last.s, true), 'Gasta uma nova rolagem para trocar o último dado') : null),
        p.st === 'fail' && !again && !ch.done && !open ? note('Dá para tentar de novo na próxima rodada.') : null);
    });
    return [h('div', 'o2-track', h('div', 'o2-track-h', h('b', null, `Rodada ${rd}`), h('span', 'muted', `${n} dados em sequência, cada um igual ou maior que o anterior`)), gm() && !ch.done && !open ? acts(roundBtn(ch)) : null), h('div', 'o2-lanes', lanes)];
  }

  // ------------------------------------------------ hack social
  function boardSoc(ch) {
    const R = calcSoc(ch, recsOf(ch));
    const sec = gm() ? getSec(ch) : null;
    const qs = ch.qs || [];
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id];
      const max = triesSoc(O.skDie(cur(c).d, 'intuicao'));
      const o = ((S.o2so ||= {})[ch.id + c.id] ||= qs.map(() => ''));
      const can = canAct(c) && !ch.done && !R.open && p.used < max && !p.wait;
      return lane(c, h('small', 'muted', `Tentativas: ${p.used} de ${max}`),
        can ? h('div', 'o2-lane-b', qs.map((q, i) => h('label', 'rt-f', h('span', null, q), h('input', { class: 'rt-in', value: o[i] || '', maxLength: 80, oninput: (e) => (o[i] = e.target.value) }))),
          acts(btn('rt-btn primary sm', 'check', 'Tentar a senha', () => { if (o.every((x) => !x.trim())) return api.toast('Responda às perguntas'); document.activeElement?.blur?.(); logX(ch, c, 'guess', `responde: ${o.map((x) => x.trim() || '?').join(' · ')}`, { g: o.map((x) => x.trim().slice(0, 80)) }); }))) : p.wait ? note('Esperando o Mestre conferir.') : !R.open && p.used >= max ? note('Sem mais tentativas. Outra pessoa ainda pode tentar.') : null);
    });
    const hist = R.gs.slice().reverse().map((x) => h('div', 'o2-guess', h('b', null, x.who), h('div', 'o2-hits', x.g.map((g, i) => {
      const ok = x.a?.[i];
      const cls = 'o2-hit ' + (ok ? 'ok' : x.a ? 'bad' : 'help');
      return gm() && !R.open ? h('button', { class: cls, title: 'Clique para marcar como certa ou errada', onclick: () => { const a = qs.map((_, j) => (x.a?.[j] ? 1 : 0)); a[i] = ok ? 0 : 1; reply(ch, x.id, x.cid, `${x.who}: ${a.filter(Boolean).length} de ${a.length} certas`, { a }); } }, `${g || '?'} ${ok ? '✓' : x.a ? '✗' : '…'}`) : h('span', { class: cls }, `${g || '?'} ${ok ? '✓' : x.a ? '✗' : '…'}`);
    }))));
    return [h('div', 'o2-track', h('div', 'o2-track-h', h('b', null, R.open ? 'Senha descoberta!' : `${qs.length} pergunta${qs.length > 1 ? 's' : ''}`)), h('ol', null, qs.map((q, i) => h('li', null, q, sec ? h('small', 'muted', ` Resposta: ${sec.as[i] || '(sem resposta)'}`) : null))),
      gm() ? h('small', 'muted', sec ? 'O app confere sozinho. Se alguém acertou com outras palavras, clique na resposta para aceitar.' : 'As respostas não estão neste aparelho: clique em cada resposta para dizer se está certa.') : null),
    h('div', 'o2-lanes', lanes), hist.length ? h('section', 'o2-card', h('h3', null, 'Tentativas'), h('div', 'o2-guesses', hist)) : null];
  }

  // ------------------------------------------------ rádio modificado
  function boardRadio(ch) {
    const R = calcRadio(ch, recsOf(ch));
    const sec = gm() ? getSec(ch) : null;
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id];
      const o = ((S.o2ro ||= {})[ch.id + ch.v + c.id] ||= { l: [] });
      const can = canAct(c) && !ch.done && !p.ok;
      const chip = (i, on) => h('button', { class: 'o2-word' + (on ? ' on' : ''), disabled: !can, onclick: () => { o.l = on ? o.l.filter((x) => x !== i) : [...o.l, i]; T.renderTab(); } }, p.sets[i]);
      return lane(c, p.ok ? stTag('Mensagem completa', 'ok') : null,
        !p.scan ? (can ? acts(btn('rt-btn primary sm', 'audio-lines', 'Sintonizar (Tecnologia)', () => chTest(ch, c, 'scan', 'tecnologia', 0, { label: `${ch.nm}: sintonizar` }), 'Quanto maior o resultado, menos pedaços falsos')) : note('Ainda não sintonizou.'))
          : !p.sets ? note('O rádio chia: esperando o Mestre.')
            : h('div', 'o2-lane-b',
              h('div', 'o2-words line', o.l.length ? o.l.map((i) => chip(i, true)) : h('span', 'muted', p.ok ? R.text : 'Clique nos pedaços na ordem da frase. Alguns podem ser falsos.')),
              !p.ok ? h('div', 'o2-words', p.sets.map((_, i) => i).filter((i) => !o.l.includes(i)).map((i) => chip(i, false))) : null,
              p.tries.length && !p.ok ? h('small', 'muted', p.tries.at(-1).ok === null ? 'Esperando o Mestre conferir…' : `Não faz sentido ainda. Tentativas: ${p.tries.length}`) : null,
              can && o.l.length > 1 ? acts(btn('rt-btn primary sm', 'check', 'É esta a mensagem', () => logX(ch, c, 'ord', `monta: "${o.l.map((i) => p.sets[i]).join(' ')}"`, { g: o.l.map((i) => p.sets[i]) }))) : null));
    });
    return [R.open || sec ? h('div', 'o2-track', h('div', 'o2-track-h', h('b', null, R.open ? `"${R.text}"` : 'Só você vê a frase'), sec && !R.open ? h('span', 'muted', `${sec.sets.join(' / ')} · falsos: ${sec.fake.join(', ') || 'nenhum'}`) : null)) : gm() ? note('A frase não está neste aparelho: apague este desafio e crie outro.') : null, h('div', 'o2-lanes', lanes)];
  }

  // ------------------------------------------------ campos do "Novo desafio"
  const DEF = { esc: { per: 8, emo: 6, intu: 6, dt: 10, goal: 0 }, ext: { dt: 10, mp: 20, fail: 3, open: true, sk: 'percepcao' }, hack: { n: 4 }, lab: { n: 5 }, soc: { qa: [['', ''], ['', '']] }, radio: { frase: '', falsos: '' } };
  function form(f, { num, dsel, dtSel }) {
    const p = f.p;
    const re = () => T.renderTab();
    if (f.ty === 'esc') {
      p.goal ||= O.die(4) + O.die(4);
      return [dsel('per', 'Percepção do algoz', O.STEPS), dsel('emo', 'Emoção do algoz', O.STEPS), dsel('intu', 'Intuição do algoz', O.STEPS), dtSel('dt', 'DT para se esconder'), num('goal', 'Rodadas até ele desistir (2d4)', 1, 12)];
    }
    if (f.ty === 'ext') return [dtSel('dt', 'DT'), h('label', 'rt-f', h('span', null, 'Meta de pontos'), h('div', 'rt-row', sel('Duração', [20, 35, 50].includes(p.mp) ? p.mp : 0, [[20, 'Curta (20)'], [35, 'Média (35)'], [50, 'Longa (50)'], [0, 'Outra']], (v) => { if (+v) p.mp = +v; re(); }), T.stepper(p.mp, (v) => { p.mp = O.clamp(v, 5, 200); re(); }))), num('fail', 'Falhas até fracassar', 1, 9),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: p.open, onchange: (e) => { p.open = e.target.checked; re(); } }), 'Aberto: os jogadores escolhem as perícias'),
      !p.open ? h('label', 'rt-f', h('span', null, 'Perícia'), sel('Perícia', p.sk, O.skillRows(kit.setOf()).map((k) => [k.key, k.n]), (v) => (p.sk = v))) : null];
    if (f.ty === 'hack') return [h('label', 'rt-f', h('span', null, 'Segurança'), sel('Segurança', p.n, [[4, 'Baixa: 4 dados (computador doméstico)'], [5, 'Média: 5 dados (rede pequena)'], [6, 'Alta: 6 dados (rede grande)'], [7, 'Muito alta: 7 dados (inteligência, militar)']], (v) => (p.n = +v)))];
    if (f.ty === 'lab') return [num('n', 'Dados da análise', 4, 6)];
    if (f.ty === 'soc') return [h('div', 'rt-fld o2-wide', h('label', null, 'Perguntas e respostas (as respostas ficam só com você)'),
      p.qa.map((x, i) => h('div', 'o2-qa', h('input', { class: 'rt-in', value: x[0], placeholder: 'Ex.: Qual é o nome do cachorro?', maxLength: 120, oninput: (e) => (x[0] = e.target.value) }), h('input', { class: 'rt-in', value: x[1], placeholder: 'Resposta (use / para aceitar outra)', maxLength: 120, oninput: (e) => (x[1] = e.target.value) }), btn('rt-ib', 'x', null, () => { p.qa.splice(i, 1); re(); }, 'Tirar'))),
      p.qa.length < 6 ? btn('rt-btn ghost sm', 'plus', 'Pergunta', () => { p.qa.push(['', '']); re(); }) : null)];
    return [h('label', 'rt-f o2-wide', h('span', null, 'Frase, com os pedaços separados por /'), h('input', { class: 'rt-in', value: p.frase, maxLength: 300, placeholder: 'ele voltou / pela porta / do porão', oninput: (e) => (p.frase = e.target.value) })), h('label', 'rt-f o2-wide', h('span', null, 'Pedaços falsos, separados por /'), h('input', { class: 'rt-in', value: p.falsos, maxLength: 300, placeholder: 'no telhado / amanhã / três vezes', oninput: (e) => (p.falsos = e.target.value) }))];
  }
  // dados do desafio pronto para o estado; segredos saem daqui e ficam com o Mestre. null = falta algo
  const split = (s) => String(s).split('/').map((x) => x.trim()).filter(Boolean).slice(0, 12);
  function prepare(ch) {
    if (ch.ty === 'soc') {
      const qa = ch.qa.filter((x) => x[0].trim());
      if (!qa.length) return api.toast('Escreva pelo menos uma pergunta'), null;
      const { qa: _, ...out } = ch;
      setSec(ch, { as: qa.map((x) => x[1].trim()) });
      return { ...out, qs: qa.map((x) => x[0].trim()) };
    }
    if (ch.ty === 'radio') {
      const sets = split(ch.frase);
      if (sets.length < 2) return api.toast('Separe a frase em pelo menos dois pedaços com /'), null;
      setSec(ch, { sets, fake: split(ch.falsos) });
      const { frase, falsos, ...out } = ch;
      return out;
    }
    return ch;
  }
  const BOARDS = { esc: boardEsc, ext: boardExt, hack: boardSeq, lab: boardSeq, soc: boardSoc, radio: boardRadio };
  return { DEF, form, prepare, answer, BOARDS };
}
