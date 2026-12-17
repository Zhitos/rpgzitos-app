// Rolagens com a cara do livro e a janela de conjurar ritual.
// O registro de rolagens da mesa (table.js) pergunta a T.sysx.logCard(r) como desenhar cada rolagem; aqui os d20 viram
// hexágonos de tinta, o dado que valeu fica grande e o resultado sai como carimbo (Acertou, Crítico, Falha…).
import * as O from './rules.js';

const HEX = '24,2 43,13 43,35 24,46 5,35 5,13';
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
// só anima rolagens recém-chegadas, uma vez (o registro é redesenhado a cada rolagem nova)
const seen = new Set();
const RESIST = { vontade: 'vontade', fortitude: 'fortitude', reflexos: 'reflexos', percepcao: 'percepcao', intuicao: 'intuicao' };
export const resistOf = (txt) => RESIST[Object.keys(RESIST).find((k) => O.norm(txt || '').includes(k))] || '';

export function installRolls(T, hooks, V, U) {
  const { h, api, S, ic, btn, me } = T;
  const gm = () => T.isGm();
  const put = (node, ...kids) => node.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

  const dieEl = (v, cls, i) => {
    const el = h('span', { class: 'op-d20 ' + cls, style: { '--i': i } });
    el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><polygon points="${HEX}"/></svg>`;
    el.append(h('b', null, v));
    return el;
  };
  const fresh = (r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    if (seen.size > 400) seen.delete(seen.values().next().value);
    return Date.now() - (r.ts || 0) < 5000;
  };
  const stamp = (text, kind, sub) => h('div', { class: 'op-stampbox ' + kind }, h('b', null, text), sub ? h('small', null, sub) : null);

  // ------------------------------------------------------------ teste, ataque, iniciativa, reação
  function rollCard(r) {
    const d = r.d;
    const isFresh = fresh(r);
    const keep = d.ki ?? d.dice.indexOf(Math.max(...d.dice));
    const kept = d.dice[keep];
    const crit = d.crit === 'crit';
    let out = null;
    if (d.out) out = crit ? ['CRÍTICO', 'crit'] : d.out === 'hit' ? ['ACERTOU', 'ok'] : ['ERROU', 'bad'];
    else if (crit) out = ['CRÍTICO', 'crit'];
    else if (d.df != null && d.ok != null) out = d.ok ? ['SUCESSO', 'ok'] : ['FALHA', 'bad'];
    const card = h('div', { class: 'op-rc ' + (d.t || 'test') + (out ? ' res-' + out[1] : '') + (isFresh ? ' fresh' : '') + (r.secret ? ' secret' : '') });
    card.append(h('div', 'op-rc-h',
      h('b', 'op-rc-who', d.who),
      h('span', 'op-rc-lb', d.label),
      d.sub ? h('em', null, d.sub) : null,
      r.secret ? h('em', 'sec', 'secreta') : null));
    const dice = h('div', 'op-rc-dice');
    d.dice.forEach((v, i) => dice.append(dieEl(v, i === keep ? 'keep' + (v === 20 || (crit && d.t === 'atk') ? ' max' : '') + (v === 1 ? ' min' : '') : 'drop', i)));
    const row = h('div', 'op-rc-row', dice);
    const parts = h('div', 'op-rc-parts');
    for (const p of d.parts || []) parts.append(h('span', 'op-rc-part', (p.v >= 0 ? '+' : '−') + Math.abs(p.v), p.l ? h('small', null, p.l) : null));
    if ((d.parts || []).length) row.append(parts);
    row.append(h('div', { class: 'op-rc-total', title: `${kept}${(d.parts || []).map((p) => (p.v >= 0 ? ' + ' : ' − ') + Math.abs(p.v)).join('')}` }, h('b', null, d.total)));
    card.append(row);
    if (out) card.append(stamp(out[0], out[1], d.df != null && d.ok != null && !d.out && !d.hdt ? `Dif. ${d.df}` : ''));
    if (d.out) {
      const line = h('div', 'op-rc-hit', 'em ', h('b', null, d.tgtName));
      if (d.dmg) {
        const dd = d.dmg.rolls.flatMap((x) => x.r);
        line.append(h('span', { class: 'op-rc-dmg', title: `Dano: ${dd.join(' + ') || 'fixo'}${d.dmg.mult > 1 ? ' (x' + d.dmg.mult + ')' : ''} = ${d.dmg.raw}${d.rd ? ` − RD ${d.rd}` : ''}` }, h('b', null, d.final), ' de dano', d.dmg.type ? h('small', null, ' ' + d.dmg.type) : null, d.rd ? h('small', null, ` (${d.dmg.raw} − RD ${d.rd})`) : null));
      }
      card.append(line);
      if (d.eff) card.append(h('div', 'op-rc-eff', d.eff));
      const tgt = api.get(d.tgt);
      if (d.final > 0 && !d.ap && tgt && T.canCtl(tgt)) card.append(btn('rt-btn primary sm', 'heart', `Aplicar ${d.final} de dano em ${d.tgtName}`, () => T.applyDamage(r)));
      if (d.ap) card.append(h('div', 'rt-applied', ic('check'), 'Dano aplicado'));
    } else if (d.eff) card.append(h('div', 'op-rc-eff', d.eff));
    if (d.cost) card.append(h('div', 'op-rc-eff', `Gastou ${d.cost} PE`));
    for (const m of d.mods || []) card.append(h('div', 'op-rc-note', `${m.l}: ${m.d > 0 ? '+' : '−'}${Math.abs(m.d)}d20`));
    for (const n of d.notes || []) card.append(h('div', 'op-rc-note', n));
    return card;
  }

  // ------------------------------------------------------------ ritual conjurado
  function ritualCard(r) {
    const d = r.d;
    const x = d.rit;
    const isFresh = fresh(r);
    const el0 = O.ELEM[x.el?.[0]];
    const card = h('div', { class: 'op-rc op-rc-rit' + (isFresh ? ' fresh' : '') + (r.secret ? ' secret' : ''), style: { '--c': el0?.c || '#6e0a0f' } });
    const sym = h('div', 'op-rc-sym', symNode(x.sym, x.symu, x.el?.[0], d.label));
    const form = x.form === 'dis' ? 'Discente' : x.form === 'ver' ? 'Verdadeiro' : '';
    card.append(h('div', 'op-rc-h',
      h('b', 'op-rc-who', d.who), h('span', 'op-rc-lb', 'conjura'), r.secret ? h('em', 'sec', 'secreta') : null));
    card.append(h('div', 'op-rit-top', sym, h('div', 'op-rit-id',
      h('b', 'op-rit-n', d.label),
      h('div', 'op-rit-tags', h('span', 'op-circ', `${ROMAN[x.ci] || x.ci}º círculo`), V.elems(x.el || []), form ? h('span', 'rt-tag bad', form) : null)),
      h('div', 'op-rit-dt', h('small', null, 'DT'), h('b', null, x.dt))));
    card.append(h('div', 'op-rit-cost', `Gastou ${d.cost} PE`, x.left != null ? h('small', null, ` · sobram ${x.left}`) : null));
    if (d.text) card.append(h('div', 'op-rc-note op-rit-x', String(d.text).replace(/^DT \d+[^\n]*\n?/, '')));
    const sk = x.sk && O.SK_BY[x.sk];
    if (sk) card.append(btn('rt-btn sm', 'shield', `Resistir: ${sk.n} (DT ${x.dt})`, () => resist(x.sk, x.dt), 'Rola o teste de resistência contra a DT do ritual'));
    return card;
  }
  // quem resiste: o token escolhido (se for seu) ou o seu agente
  function resist(skId, dt) {
    const actor = T.infos().find((i) => i.id === S.actor);
    let inf = actor && T.canCtl(actor.tok) ? actor : null;
    const c = inf?.char || (!inf && T.myChar()) || null;
    if (!inf && c) inf = T.infos().find((i) => i.char?.id === c.id) || null;
    if (c) return hooks.testSkill(c, skId, inf, dt);
    const key = { vontade: 'von', fortitude: 'fort', reflexos: 'ref', percepcao: 'perc' }[skId];
    if (inf?.mon && key) {
      const [n, b] = inf.mon[key] || [1, 0];
      T.log(hooks.roll20({ label: O.SK_BY[skId].n, n, parts: b ? [{ l: 'Bônus', v: b }] : [], df: dt, tok: inf }), S.secret);
      return T.renderDock();
    }
    api.toast('Escolha um token seu no mapa ou crie um agente para resistir');
  }

  // símbolo do ritual: imagem do livro, imagem enviada por quem criou ou o símbolo do elemento
  function symNode(sym, uid, el, name) {
    if (sym && /^f:/.test(sym)) return V.fileImg(sym, uid, 'op-rsym', name);
    if (sym) return h('img', { class: 'op-rsym', src: sym, alt: name || '' });
    return U.elSym(el, 64) || h('span', 'op-elsym');
  }
  const ritualSymSrc = (r) => (r.img?.[0] ? { sym: 'rpg-op/rituais/' + r.img[0] } : r.symf ? { sym: r.symf, symu: r.symu } : {});
  U.symNode = symNode;

  hooks.logCard = (r) => {
    const d = r.d;
    if (d.t === 'abil' && d.rit) return ritualCard(r);
    if (d.dice?.length && d.sides === 20) return rollCard(r);
    return null;
  };

  // ------------------------------------------------------------ conjurar
  // estado da membrana do lugar de quem conjura: o que ele permite, o custo certo e o que impede
  const membRit = (inf, r, form) => {
    const mem = T.mistFx?.(inf, 'rit') || null;
    const out = { mem, cost: O.ritualCost(r, form), problems: [], notes: [], verOk: !!r.ver };
    if (!mem) return out;
    if (mem.block) out.problems.push(`Membrana ${mem.n}: não dá para usar rituais aqui`);
    if (mem.maxCirc && r.ci > mem.maxCirc) out.problems.push(`Membrana ${mem.n}: só rituais até o ${mem.maxCirc}º círculo`);
    if (mem.noForms && form) out.problems.push(`Membrana ${mem.n}: sem as formas discente e verdadeira`);
    if (mem.verFree) {
      out.verOk = true;
      if (form === 'ver') { out.cost = O.ritualCost(r, ''); out.notes.push('Membrana Arruinada: forma verdadeira sem PE adicional e sem requisitos'); }
    }
    return out;
  };
  hooks.cast = (c, inf, r, form = '') => {
    const cur = T.charById(c.id)?.d || c.d;
    const der = O.derive(cur);
    const mr = membRit(inf, r, form);
    if (mr.problems.length && !gm()) return api.toast(mr.problems[0]);
    const cost = mr.cost;
    if (cost > cur.pm) return api.toast(`PE insuficiente: ${r.n} custa ${cost} e você tem ${cur.pm}`);
    if (cost > der.lim && !gm()) return api.toast(`${r.n} custa ${cost} PE, mas o seu limite por turno é ${der.lim}`);
    const dt = O.ritualDt(cur, der, r);
    const form2 = form === 'dis' ? 'Discente' : form === 'ver' ? 'Verdadeiro' : 'Padrão';
    const left = cur.pm - cost;
    const d = {
      t: 'abil', who: inf?.name || cur.name, tok: inf?.id, label: r.n, sub: `Ritual · ${r.ci}º círculo · ${O.ritualElems(r)}${form ? ' · ' + form2 : ''}`, cost, costL: 'PE',
      rit: { ci: r.ci, el: (r.el || []).slice(0, 4), form, dt, left, sk: resistOf(r.re), ...ritualSymSrc(r) },
    };
    d.text = [`DT ${dt}${r.re ? ' · ' + r.re : ''}`, mr.notes[0] || (mr.mem && !mr.mem.lawless ? `Membrana ${mr.mem.n}` : ''), [r.ex, r.al, r.tg, r.du].filter(Boolean).join(' · '), r.x].filter(Boolean).join('\n').slice(0, 900);
    T.putChar(c, { ...cur, pm: left });
    if (inf) T.markUsed?.(inf.id, 'std');
    T.log(d, S.secret);
    T.renderDock();
  };

  // janela de conjurar: símbolo, forma (padrão, discente, verdadeiro), custo em PE, DT e o que sobra
  hooks.castDialog = (c, inf, r, form0 = '') => {
    let form = form0 === 'dis' && r.dis ? 'dis' : form0 === 'ver' && r.ver ? 'ver' : '';
    const box = h('div', 'op-cast');
    const m = T.modal('Conjurar ritual', box);
    m.el.classList.add('op-castov');
    const draw = () => {
      const cur = T.charById(c.id)?.d || c.d;
      const der = O.derive(cur);
      const mr = membRit(inf, r, form);
      const mist = mr.mem;
      const cost = mr.cost;
      const dt = O.ritualDt(cur, der, r);
      const left = cur.pm - cost;
      const maxC = O.maxCircle(cur);
      const problems = [];
      if (cost > cur.pm) problems.push(`PE insuficiente: faltam ${cost - cur.pm}`);
      if (cost > der.lim && !gm()) problems.push(`Passa do seu limite de ${der.lim} PE por turno`);
      const warns = [];
      if (gm()) warns.push(...mr.problems.map((p) => p + ' (o Mestre pode, se precisar)'));
      else problems.push(...mr.problems);
      if (r.ci > maxC && !(mist?.verFree && form === 'ver')) warns.push(`Círculo acima do que você lança (${maxC}º)`);
      const forms = [['', 'Padrão'], r.dis ? ['dis', 'Discente'] : null, r.ver || mist?.verFree ? ['ver', 'Verdadeiro'] : null].filter(Boolean);
      const pct = (n) => Math.max(0, Math.min(100, (100 * n) / Math.max(1, cur.pmMax)));
      put(box,
        h('div', { class: 'op-cast-top', style: { '--c': O.ELEM[r.el?.[0]]?.c || '#6e0a0f' } },
          h('div', 'op-cast-sym', symNode(ritualSymSrc(r).sym, r.symu, r.el?.[0], r.n)),
          h('div', 'op-cast-id', h('b', null, r.n), h('div', 'op-rit-tags', h('span', 'op-circ', `${ROMAN[r.ci]}º círculo`), V.elems(r.el || []), V.srcTag(r)))),
        h('div', 'op-cast-forms', forms.map(([id, l]) => h('button', { type: 'button', class: 'op-cf' + (form === id ? ' on' : ''), onclick: () => { form = id; draw(); } }, h('b', null, l), h('small', null, `${membRit(inf, r, id).cost} PE`)))),
        h('div', 'op-cast-nums',
          h('div', 'op-cast-dt', h('small', null, 'DT'), h('b', null, dt), dt !== der.dt ? h('em', null, 'afinidade +2') : null),
          h('div', 'op-cast-pe',
            h('div', 'op-cast-pe-t', h('span', null, 'Esforço'), h('b', null, `${cur.pm} → ${Math.max(0, left)}`), h('small', null, ` de ${cur.pmMax}`)),
            h('div', { class: 'op-cast-bar' + (problems.length ? ' bad' : '') }, h('i', { class: 'keep', style: { width: pct(Math.max(0, left)) + '%' } }), h('i', { class: 'spend', style: { left: pct(Math.max(0, left)) + '%', width: pct(Math.min(cost, cur.pm) ) + '%' } })),
            h('small', 'muted', `Limite de ${der.lim} PE por turno`))),
        h('div', 'op-cast-meta', [r.ex && `Execução: ${r.ex}`, r.al && `Alcance: ${r.al}`, r.tg, r.du && `Duração: ${r.du}`, r.re && `Resistência: ${r.re}`].filter(Boolean).map((t) => h('span', null, t))),
        mist && !mist.lawless ? h('div', 'op-cast-mist', ic('cloud-fog'), h('b', null, `Membrana ${mist.n}`), h('span', null, mr.notes[0] || mist.short)) : mist ? h('div', 'op-cast-mist', ic('cloud-fog'), h('b', null, 'Membrana Rompida'), h('span', null, 'Sem regras aqui: o Mestre decide o que acontece com o ritual.')) : null,
        h('div', 'op-cast-x', T.prose(r.x || '')),
        problems.map((p) => h('div', 'op-cast-bad', ic('x'), p)),
        warns.map((p) => h('div', 'op-cast-warn', p)),
        h('div', 'op-hbfoot',
          h('span', 'grow'),
          btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
          h('button', { class: 'rt-btn primary', disabled: !!problems.length, onclick: () => { m.close(); hooks.cast(c, inf, r, form); } }, ic('sparkles'), `Conjurar (${cost} PE)`)));
    };
    draw();
  };
  return hooks;
}
