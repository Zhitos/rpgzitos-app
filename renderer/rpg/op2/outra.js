// Ordem 2, em todos os desafios com teste: (1) "outra ação", que deixa o turno aberto até o Mestre decidir entre vantagem,
// penalidade ou só passar a vez; (2) RA e RB à vista: cartões de escolha e a última rolagem com o dado que valeu.
// Registros (d.ch): 'oa' o jogador diz o que quer fazer; 'oax' desiste; 'dec' o Mestre responde (to: o 'oa'; st: passos ou pass: 1).
import * as O from './rules.js';

export const ROUNDS = ['esc', 'furt', 'pers']; // desafios em que cada um tem uma ação por rodada
export const OUT_ACTS = ['oa', 'oax', 'dec'];
const sorted = (recs) => [...recs].sort((a, b) => (a.ts || 0) - (b.ts || 0) || String(a.id).localeCompare(String(b.id)));
// cid → { st: 'wait' | 'mod' | 'pass', id, text, n (passos), rd, off (a vantagem ou penalidade já foi usada num teste) }
export function calcOut(ch, recs) {
  const P = {};
  const rounds = ROUNDS.includes(ch.ty);
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    const p = P[c.cid];
    if (c.act === 'oa') {
      if (p && (p.st === 'wait' || p.st === 'mod' || p.off) && (!rounds || p.rd === c.rd) && !(p.off && !rounds)) continue;
      P[c.cid] = { st: 'wait', id: r.id, text: String(r.d.oa || ''), n: 0, rd: c.rd };
    } else if (c.act === 'oax') { if (p?.st === 'wait') delete P[c.cid]; }
    else if (c.act === 'dec') {
      if (p?.st !== 'wait' || p.id !== c.to) continue;
      if (c.pass) p.st = 'pass'; else { p.st = 'mod'; p.n = O.clamp(O.int(c.st), -2, 2); }
    } else if (p && (p.st === 'mod' || p.st === 'pass') && c.cid) {
      if (r.d.r) { p.off = true; p.st = ''; } else if (p.st === 'pass') p.st = '';
    }
  }
  if (rounds) for (const [cid, p] of Object.entries(P)) if (p.rd !== (O.int(ch.rd, 1) || 1)) delete P[cid];
  return P;
}
// qual rolagem o desafio usou neste teste: 'ra', 'rb', '2' (as duas maiores) ou '' (nenhuma); v: quanto; x: para quê
export function usou(ty, act, r) {
  if (!r) return null;
  const crit = r.crit === 'crit';
  const two = r.ra + (r.second || 0);
  if (ty === 'arromb' || ty === 'ext') return r.ok ? (crit ? { k: '2', v: two, x: 'pontos (crítico: as duas maiores)' } : { k: 'ra', v: r.ra, x: 'pontos' }) : { k: '', x: 'falhou: não soma' };
  if (ty === 'escalar') return !r.ok ? { k: '', x: 'falhou: não avança' } : act === 'rap' ? { k: 'ra', v: r.ra, x: 'pontos' } : { k: 'rb', v: r.rb, x: 'pontos' };
  if (ty === 'alcan') return r.ok ? { k: '', x: 'alcançou, sem dano' } : act === 'arr' ? { k: 'ra', v: r.ra, x: 'de dano' } : { k: 'rb', v: r.rb, x: 'de dano' };
  if (ty === 'pers') return act === 'atr' ? (r.ok ? { k: 'rb', v: r.rb, x: 'a menos nas metas' } : { k: '', x: 'não atrapalhou' }) : !r.ok ? { k: 'rb', v: r.rb, x: 'PA (falhou)' } : act === 'cut' ? { k: '2', v: two, x: 'PA (as duas maiores)' } : { k: 'ra', v: r.ra, x: 'PA' };
  return null;
}
const passos = (n) => `${n > 0 ? '+' : '−'}${Math.abs(n)} passo${Math.abs(n) > 1 ? 's' : ''}`;

export function installOutra(T, { gm, btn, stTag, recsOf, canAct, logX }) {
  const { h, S, api } = T;
  const nm = (c) => c.d.name || 'Sem nome';
  const outOf = (ch, cid) => calcOut(ch, recsOf(ch))[cid] || null;

  // cartão de escolha. ops: [{ on, k: 'RA' | 'RB' | '2×', t, dt, ok, no, tip, main }]
  const escolha = (...ops) => h('div', 'o2-ch-ops', ops.filter(Boolean).map((o) => h('button', { type: 'button', class: 'o2-ch-op' + (o.main ? ' main' : ''), title: o.tip || '', onclick: o.on },
    h('span', { class: 'o2-ch-k ' + (o.k === 'RB' ? 'krb' : 'kra') }, o.k), h('span', 'o2-ch-t', h('b', null, o.t), h('small', null, o.dt)),
    h('span', 'o2-ch-x', h('span', 'ok', h('i', null, 'Passou'), h('span', null, o.ok)), h('span', 'no', h('i', null, 'Falhou'), h('span', null, o.no))))));

  // depois do quadro pronto: última rolagem, pedido pendente e o botão "Outra ação"
  function aplicar(root, ch, chars) {
    const recs = recsOf(ch);
    const P = calcOut(ch, recs);
    if (['arromb', 'ext', 'escalar', 'alcan', 'pers'].includes(ch.ty)) root.querySelector('.o2-lanes')?.before(h('div', 'o2-legend', h('span', null, h('b', 'o2-ch-k kra', 'RA'), 'rolagem alta: o maior resultado entre os seus dados'), h('span', null, h('b', 'o2-ch-k krb', 'RB'), 'rolagem baixa: o menor resultado')));
    for (const lane of root.querySelectorAll('.o2-lane[data-cid]')) {
      const c = chars.find((x) => x.id === lane.dataset.cid);
      if (!c) continue;
      const last = sorted(recs.filter((r) => r.d.ch.cid === c.id && r.d.r && usou(ch.ty, r.d.ch.act, r.d.r))).at(-1);
      if (last) {
        const u = usou(ch.ty, last.d.ch.act, last.d.r);
        const pill = (k, v) => h('span', { class: `o2-ch-k k${k}` + (u.k === k || (u.k === '2' && k === 'ra') ? ' use' : ' off') }, k.toUpperCase() + ' ' + v);
        (lane.querySelector('.o2-lane-b') || lane.querySelector('.o2-lane-h')).after(h('div', 'o2-lastr', h('small', null, 'Última rolagem'), pill('ra', last.d.r.ra), pill('rb', last.d.r.rb), h('small', null, u.k ? `valeu ${u.k === '2' ? 'RA + a segunda maior' : u.k.toUpperCase()}: ${u.v} ${u.x}` : u.x)));
      }
      const turn = lane.querySelector('[data-turn]');
      const p = P[c.id];
      const head = (t, cls) => { const e = stTag(t, cls); e.classList.add('o2-oa-t'); lane.querySelector('.o2-lane-h').append(e); };
      if (p?.st === 'wait' && !ch.done) {
        for (const e of lane.querySelectorAll('.o2-acts, .o2-opts, .o2-more, .o2-ch-ops')) e.remove();
        lane.dataset.oa = 'wait';
        const say = (text, more) => logX(ch, c, 'dec', text, { who: 'Mestre' }, { to: p.id, ...more });
        const dec = (n) => btn('rt-btn sm ' + (n > 0 ? 'primary' : 'ghost'), null, `${n > 0 ? 'Vantagem' : 'Penalidade'}: ${passos(n)}`, () => say(`outra ação de ${nm(c)}: ${n > 0 ? 'vantagem' : 'penalidade'}, ${passos(n)} no teste do desafio`, { st: n }), `${nm(c)} ainda faz o teste do desafio, com ${passos(n)}`);
        lane.append(h('div', 'o2-oa', h('div', null, h('small', null, `${nm(c)} quer fazer outra ação`), h('q', null, p.text)),
          gm() ? h('div', 'o2-acts', dec(1), dec(2), dec(-1), dec(-2), btn('rt-btn ghost sm', 'skip-forward', 'Só passa o turno', () => say(`outra ação de ${nm(c)}: feita, e passa o turno`, { pass: 1 }), 'A ação acontece e a pessoa não faz o teste do desafio agora')) : h('span', 'muted', 'Esperando o Mestre decidir: vantagem, penalidade ou só passar o turno.'),
          canAct(c) && !gm() ? h('div', 'o2-acts', btn('rt-btn ghost sm', 'x', 'Desistir e escolher de novo', () => logX(ch, c, 'oax', 'desiste da outra ação'))) : null));
        continue;
      }
      if (p?.st === 'mod') head(`${p.n > 0 ? 'Vantagem' : 'Penalidade'} do Mestre: ${passos(p.n)} no próximo teste`, p.n > 0 ? 'ok' : 'bad');
      if (p?.st === 'pass' && !ROUNDS.includes(ch.ty)) head('Usou a vez em outra ação', '');
      if (!turn || !canAct(c) || ch.done || (p && (p.st === 'mod' || (ROUNDS.includes(ch.ty) && (p.off || p.st === 'pass'))))) continue;
      const o = ((S.o2oa ||= {})[ch.id + c.id] ||= { open: false, t: '' });
      const send = () => {
        const t = o.t.trim().slice(0, 160);
        if (!t) return api.toast('Escreva o que você quer fazer');
        delete S.o2oa[ch.id + c.id];
        document.activeElement?.blur?.();
        logX(ch, c, 'oa', `quer fazer outra ação: "${t}"`, { oa: t });
      };
      if (!o.open) turn.append(btn('rt-btn ghost sm', 'sparkles', 'Outra ação', () => { o.open = true; T.renderTab(); }, 'Diga o que quer fazer. Seu turno continua aberto: o Mestre decide se dá vantagem, penalidade ou só passa o turno'));
      else {
        lane.append(h('div', 'o2-oa', h('label', 'rt-f', h('span', null, 'O que você quer fazer?'), h('input', { class: 'rt-in', value: o.t, maxLength: 160, placeholder: 'Ex.: derrubar uma estante no caminho dele', oninput: (e) => (o.t = e.target.value), onkeydown: (e) => { if (e.key === 'Enter') send(); } })),
          h('div', 'o2-acts', btn('rt-btn primary sm', 'check', 'Propor ao Mestre', send), btn('rt-btn ghost sm', 'x', 'Cancelar', () => { o.open = false; T.renderTab(); }))));
      }
    }
  }
  const pendentes = (ch) => (ch.done ? 0 : Object.values(calcOut(ch, recsOf(ch))).filter((p) => p.st === 'wait').length);
  return { outOf, escolha, aplicar, pendentes, passos };
}
