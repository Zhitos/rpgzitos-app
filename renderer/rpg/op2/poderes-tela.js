// Ordem 2: os poderes do playtest gamma na tela. Botões na ficha e na mesa, e a troca de dados depois de rolar
// (marcadores de Análise, Olhar Infalível, Prontidão e Mentor), direto no cartão da rolagem.
// Cada um só altera as próprias rolagens: quem mexe no dado de outra pessoa registra o pedido ({t:'o2aj'}) e o
// aparelho de quem rolou refaz a conta.
import * as O from './rules.js';
import * as P from './poderes.js';

export function installPoderes(T, hooks, { test, mod }) {
  const { h, api, S, btn, me } = T;
  const cur = (c) => T.charById(c.id) || c;
  const save = (c, patch) => T.putChar(c, { ...cur(c).d, ...patch });
  const setHab = (c, id, patch) => save(c, { hab: cur(c).d.hab.map((x) => (x.p === id ? { ...x, ...patch } : x)) });
  const habBy = (c, id) => cur(c).d.hab.find((x) => x.p === id);
  const infOf = (c) => T.infos().find((i) => i.char?.id === c.id) || null;
  const pay = (c, n) => {
    const d = cur(c).d;
    n = O.pdLoss(d, n);
    if (d.pd < n) return api.toast(`Precisa de ${n} PD`), false;
    save(c, { pd: d.pd - n });
    return true;
  };
  const say = (c, text) => T.note(`${cur(c).d.name || 'Alguém'} ${text}`, 'sys');
  const upd = () => { T.renderDock?.(); if (S.tab !== 'mesa') T.renderTab(); };
  const mine = (c) => !!c && c.uid === me.id;
  hooks.fillImpeto = (hab, n) => hab.map((x) => (x.p === 'impeto' ? { ...x, u: O.clamp((x.u || 0) + n, 0, x.sp) } : x));

  // teste feito por um poder: Intuição, Medicina ou a perícia da ajuda
  const pwTest = (c, key, dt, label, more = {}) => {
    const d0 = cur(c).d;
    const at = O.skillAt(key);
    const d = test({ label, sub: `${O.AT_BY[at].n} d${O.atDie(d0, at)} + ${O.skillName(key)} d${O.skDie(d0, key)}`, at: O.atDie(d0, at), sk: O.skDie(d0, key), inf: infOf(c), c: cur(c), dt, key });
    T.log(Object.assign(d, more));
    return d;
  };
  const addDie = (die, why) => {
    const m = mod();
    if (m.extra.length + m.pw.length >= 2) return api.toast('No máximo 4 dados por teste'), false;
    m.extra.push(die);
    api.toast(`${why}: +d${die} na próxima rolagem`);
    return true;
  };
  // a rodada do combate, para os poderes de uma vez por rodada (fora de combate não trava)
  const roundKey = () => { const c = T.state().combat; return c?.on ? `r${c.ts || 0}:${c.round || 1}` : ''; };
  const allies = (c) => T.chars().filter((x) => x.id !== c.id && x.d.name && (!T.isGmUid(x.uid) || T.isGm()));

  // ------------------------------------------------ botões de um poder
  hooks.powerBtns = (c, x, redraw = upd) => {
    const p = P.POWER_BY[x.p];
    if (!p) return null;
    const row = h('div', 'o2-pwb');
    const d = cur(c).d;
    const act = (label, fn, title, off) => row.append(h('button', { class: 'rt-chip', title, disabled: !!off, onclick: () => { fn(); redraw(); } }, label));
    if (p.boost) {
      const m = mod();
      const b = P.boostOf(d, p.id);
      const on = m.pw.includes(p.id);
      row.append(h('button', { class: 'rt-chip' + (on ? ' on' : ''), title: `${p.x} Só gasta se o próximo teste combinar.`, onclick: () => {
        if (on) m.pw = m.pw.filter((y) => y !== p.id);
        else if (d.pd < b.pd) return api.toast(`Precisa de ${b.pd} PD`);
        else if (m.extra.length + m.pw.length >= 2) return api.toast('No máximo 4 dados por teste');
        else m.pw.push(p.id);
        redraw();
      } }, `${b.pd} PD: +d${b.die}${on ? ' ligado' : ''}`));
    } else if (p.id === 'impeto') {
      const spend = (n, fn) => { if ((habBy(c, 'impeto')?.u || 0) < n) return; if (fn() !== false) setHab(c, 'impeto', { u: habBy(c, 'impeto').u - n }); };
      act('1 espaço: +d4', () => spend(1, () => addDie(4, 'Ímpeto')), 'Ação livre', x.u < 1);
      if (x.sp >= 5) act('2 espaços: +d10', () => spend(2, () => addDie(10, 'Ímpeto')), 'Ação livre', x.u < 2);
      if (x.u >= 3 && !d.atb) for (const a of O.AT) act(`3 espaços: ${a.n} +1 passo`, () => spend(3, () => { save(c, { atb: a.id }); say(c, `sobe ${a.n} um passo até o fim da cena (Ímpeto).`); }), 'Até o fim da cena', d.at[a.id] >= 12);
    } else if (p.id === 'analise') act('Analisar (ação): +2 marcadores', () => { setHab(c, 'analise', { u: Math.min(x.sp, x.u + 2) }); say(c, 'analisa a situação: 2 marcadores.'); }, 'No máximo 4 ao mesmo tempo', x.u >= x.sp);
    else if (p.id === 'incansavel') act('5 PV: ação extra', () => {
      save(c, { pv: d.pv - 5 });
      setHab(c, 'incansavel', { q: 'cena' });
      say(c, 'gasta 5 PV e age mais uma vez (Incansável).');
      hooks.afterDamage({ char: c, name: d.name, pv: d.pv, pd: d.pd }, 5);
    }, 'Uma vez por cena de conflito', x.q || d.pv < 5);
    else if (p.id === 'sextosentido') {
      if (x.b) {
        act('Usar o d10 de bônus', () => { if (addDie(10, 'Sexto Sentido')) setHab(c, 'sextosentido', { b: 0 }); }, 'Vale até o fim da cena');
        act('Recebi uma dica', () => setHab(c, 'sextosentido', { b: 0 }), 'O Mestre deu uma dica no lugar do d10');
      } else act('3 PD: Intuição DT 10', () => {
        if (!pay(c, 3)) return;
        const r = pwTest(c, 'intuicao', 10, 'Sexto Sentido', { sx: 1 });
        setHab(c, 'sextosentido', { q: 'cena', b: r.r.ok ? 1 : 0 });
      }, 'Uma vez por cena', x.q);
    } else if (p.id === 'socorrista') {
      const to = allies(c).filter((y) => !x.tg?.includes(y.id));
      row.append(h('select', { class: 'rt-sel', title: 'Uma vez por cena em cada pessoa', onchange: (e) => {
        const t = T.charById(e.target.value);
        if (!t || !pay(c, 2)) return redraw();
        setHab(c, 'socorrista', { tg: [...(habBy(c, 'socorrista')?.tg || []), t.id] });
        pwTest(c, 'medicina', 10, `Socorrista: ${t.d.name}`, { cura: { to: t.id, n: t.d.name, b: P.curaMais(d) } });
        redraw();
      } }, h('option', { value: '' }, to.length ? '2 PD: curar…' : 'Ninguém para curar'), to.map((y) => h('option', { value: y.id }, `${y.d.name} (${y.d.pv}/${y.d.pvMax} PV)`))));
    } else if (p.id === 'mentor') {
      const f = ((S.o2men ||= {})[c.id] ||= { to: '', sk: '' });
      const go = () => {
        const t = T.charById(f.to);
        if (!t || !f.sk) return;
        const sk = f.sk;
        delete S.o2men[c.id];
        pwTest(c, sk, 7, `Mentor: ajuda ${t.d.name} com ${O.skillName(sk)}`, { men: { to: t.id } });
        redraw();
      };
      row.append(
        h('select', { class: 'rt-sel', onchange: (e) => { f.to = e.target.value; go(); } }, h('option', { value: '' }, 'Ajudar…'), allies(c).map((y) => h('option', { value: y.id, selected: f.to === y.id }, y.d.name))),
        h('select', { class: 'rt-sel', onchange: (e) => { f.sk = e.target.value; go(); } }, h('option', { value: '' }, 'com a perícia…'), O.skillRows(d.set).map((r) => h('option', { value: r.key, selected: f.sk === r.key }, `${r.n} d${O.skDie(d, r.key)}`))));
      const back = P.mentorPd(d);
      if (back) act(`Quem ajudei passou: +${back} PD`, () => { save(c, { pd: Math.min(d.pdMax, d.pd + back + P.curaMais(d)) }); say(c, `recupera ${back + P.curaMais(d)} PD (Mentor).`); }, 'Use quando a pessoa que você ajudou passar no teste', d.pd >= d.pdMax);
    }
    return row.childNodes.length ? row : null;
  };
  // os mesmos botões na mesa, ao lado dos testes
  hooks.powerRow = (c, box, redraw) => {
    const list = cur(c).d.hab.filter((x) => P.POWER_BY[x.p]).map((x) => { const b = hooks.powerBtns(c, x, redraw); return b && h('div', 'o2-pwr', h('small', { title: x.x }, x.n + (x.sp ? ` ${x.u || 0}/${x.sp}` : '')), b); }).filter(Boolean);
    if (list.length) box.append(h('div', 'rt-dk-h', h('b', null, 'Poderes')), h('div', 'o2-pwrs', list));
  };

  // ------------------------------------------------ trocar um dado depois de rolar
  const sameActor = (d) => d.cid || d.tok || d.who;
  let lastMemo = null;
  // só a rolagem mais recente de cada um pode mudar
  const isLast = (rec) => {
    if (!lastMemo) {
      lastMemo = new Map();
      for (const r of [...T.recs('rpgr'), ...S.local]) if (!r.del && r.d?.t === 'o2' && r.d.r && !(lastMemo.get(sameActor(r.d))?.ts > r.ts)) lastMemo.set(sameActor(r.d), r);
      setTimeout(() => (lastMemo = null), 0);
    }
    return lastMemo.get(sameActor(rec.d))?.id === rec.id;
  };
  const stored = (rec) => (rec.secret ? rec : api.get(rec.id));
  // refaz a rolagem com o dado i valendo v (roda no aparelho de quem rolou)
  function applyDie(rec0, i, v, why, ajid, free) {
    const rec = stored(rec0);
    const old = rec?.d?.r;
    if (!old?.dice?.[i] || rec.d.ap) return;
    const d = JSON.parse(JSON.stringify(rec.d));
    const r = O.setDie(old, i, v, free);
    d.aj = [...(d.aj || []), `${why}: d${old.dice[i].s} de ${old.dice[i].v} para ${r.dice[i].v}`].slice(-12);
    if (ajid) d.ajid = [...(d.ajid || []), ajid].slice(-20);
    Object.assign(d, { r, total: r.total, crit: r.crit });
    if (r.ok == null) delete d.ok; else d.ok = r.ok;
    if (d.kind === 'atk') hooks.resolveAtk(d);
    const c = d.cid ? T.charById(d.cid) : null;
    let patch = null;
    if (c) {
      if (d.kind === 'les' || d.kind === 'tra') {
        hooks.resolveLes(d, c.d);
        patch = hooks.lesPatch(r, old, c.d, d.kind === 'les', d.tbl0);
      }
      const imp = r.ok === false && P.hasPw(c.d, 'impeto') ? 1 : 0;
      if (imp !== (d.imp || 0)) patch = { ...patch, hab: hooks.fillImpeto(c.d.hab, imp - (d.imp || 0)) };
      d.imp = imp;
      if (d.sx) patch = { ...patch, hab: (patch?.hab || c.d.hab).map((x) => (x.p === 'sextosentido' ? { ...x, b: r.ok ? 1 : 0 } : x)) };
      if (patch) T.putChar(c, { ...c.d, ...patch });
      if (d.i?.act === 'exa') hooks.exaResult(c, d, hooks.iRecs().filter((x) => x.id !== rec.id), rec.d.i.novo ?? null);
    }
    if (rec.secret) rec.d = d;
    else api.put({ ...rec, d });
  }
  // pedidos de outros para as minhas rolagens
  const busy = new Set(); // aplicar um pedido gera outros registros: não deixa o mesmo pedido entrar duas vezes
  hooks.adjustRecs = (kinds) => {
    if (!kinds.has('rpgr')) return;
    for (const a of T.recs('rpgr')) {
      if (a.del || a.d?.t !== 'o2aj' || busy.has(a.id)) continue;
      const rec = api.get(a.d.to);
      if (!rec || rec.del || rec.uid !== me.id || rec.d?.ajid?.includes(a.id)) continue;
      busy.add(a.id);
      applyDie(rec, O.int(a.d.i), O.int(a.d.v), String(a.d.why || 'Poder').slice(0, 80), a.id);
    }
  };
  const change = (rec, i, v, c, why, more = {}) => {
    if (rec.uid === me.id) {
      applyDie(rec, i, v, why, more.men, !!more.men); // a RA do Mentor entra como saiu, mesmo num dado menor
      if (rec.secret) T.renderDock?.();
    } else T.log({ t: 'o2aj', who: cur(c).d.name || me.name, text: `${why}: troca um d${rec.d.r.dice[i].s}, de ${rec.d.r.dice[i].v} para ${v}`, to: rec.id, i, v, why });
  };
  // ajuda do Mentor esperando por esta pessoa
  const menOffer = (rec) => {
    const used = new Set(T.recs('rpgr').flatMap((r) => r.d?.ajid || []));
    return T.recs('rpgr').filter((r) => !r.del && r.d?.men?.to === rec.d.cid && r.d.r?.ok && !used.has(r.id) && Math.abs(rec.ts - r.ts) < 1_800_000).sort((a, b) => b.ts - a.ts)[0] || null;
  };

  hooks.powerCard = (rec, card) => {
    const d = rec.d;
    for (const x of d.aj || []) card.append(h('div', 'rt-eff', x));
    if (d.aj && d.ch) card.append(h('div', 'muted', 'Dado trocado: o quadro do desafio já mudou. PV perdidos nele se acertam à mão.'));
    if (d.men) card.append(h('div', 'rt-eff strong', d.r.ok ? `Pode trocar um dado pela rolagem alta: ${d.r.ra}` : 'A ajuda não deu certo.'));
    if (d.sx) card.append(h('div', 'rt-eff strong', d.r.ok ? 'Pressentimento: o Mestre dá uma dica ou libera um d10 para usar até o fim da cena.' : 'Nenhum pressentimento.'));
    if (d.cura && d.r.ok) {
      const n = d.r.ra + O.int(d.cura.b);
      const done = T.recs('rpgr').some((r) => !r.del && r.d?.t === 'o2cu' && r.d.to === rec.id);
      const t = T.charById(d.cura.to);
      card.append(h('div', 'rt-eff strong', `${d.cura.n} recupera ${n} PV${d.cura.b ? ' (com Curandeiro)' : ''} e não age nesta rodada.`));
      if (!done && t && (T.isGm() || t.uid === me.id)) card.append(btn('rt-btn primary sm', 'heart', `Recuperar ${n} PV`, () => {
        const d0 = cur(t).d;
        T.log({ t: 'o2cu', who: d0.name, text: `recupera ${n} PV`, to: rec.id });
        T.putChar(t, { ...d0, pv: Math.min(d0.pvMax, d0.pv + n) });
      }));
    }
    if (d.ap || !isLast(rec)) return;
    const c = d.cid ? T.charById(d.cid) : null;
    const row = (label, dice) => card.append(h('div', 'o2-adj', h('small', null, label), h('div', 'rt-chips', dice)));
    const each = (fn) => d.r.dice.map((x, i) => fn(x, i)).filter(Boolean);
    const reroll = (who, why, cost, after) => (x, i) => btn('rt-chip', 'dices', `d${x.s} (${x.v})`, () => {
      if (!pay(who, cost)) return;
      after?.();
      change(rec, i, O.die(x.s), who, why);
    }, 'Rolar este dado de novo');
    if (mine(c)) {
      const an = c.d.hab.find((x) => x.p === 'analise');
      if (an?.u) row(`Análise: ${an.u} marcador${an.u > 1 ? 'es' : ''}`, each((x, i) => [-1, 1].map((n) => (x.v + n < 1 || x.v + n > x.s ? null : btn('rt-chip', null, `d${x.s}: ${x.v}→${x.v + n}`, () => { setHab(c, 'analise', { u: an.u - 1 }); change(rec, i, x.v + n, c, 'Análise'); }, 'Gasta 1 marcador')))).flat().filter(Boolean));
      if (d.i?.act === 'exa' && P.hasPw(c.d, 'olhar') && c.d.pd >= 2) row('Olhar Infalível (2 PD)', each(reroll(c, 'Olhar Infalível', 2)));
      const of = menOffer(rec);
      if (of) row(`Ajuda de ${of.d.who}: trocar por ${of.d.r.ra}`, each((x, i) => (of.d.r.ra !== x.v ? btn('rt-chip', null, `d${x.s}: ${x.v}→${of.d.r.ra}`, () => change(rec, i, of.d.r.ra, c, `Mentor (${of.d.who})`, { men: of.id })) : null)));
    }
    if (!rec.secret) for (const v of T.myChars()) {
      const pr = v.d.hab.find((x) => x.p === 'prontidao');
      const rk = roundKey();
      if (!pr || (rk && pr.q === rk) || v.d.pd < 2 || (d.aj || []).some((y) => y.startsWith('Prontidão'))) continue;
      row(`Prontidão de ${v.d.name} (2 PD)`, each((x, i) => (x.v === 1 ? null : reroll(v, `Prontidão (${v.d.name})`, 2, () => rk && setHab(v, 'prontidao', { q: rk }))(x, i))));
    }
  };
  hooks.logPoder = (rec) => (rec.d.t === 'o2aj' || rec.d.t === 'o2cu' ? h('div', 'rt-roll o2-roll o2x', h('div', 'o2-rh', h('b', null, rec.d.who), h('span', null, rec.d.text || ''))) : null);
}
