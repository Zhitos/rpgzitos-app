// Assimilação: o sistema na mesa (T.sysx). Dados com símbolos (Sucesso, Adaptação e Pressão), Cabo de Guerra entre
// Determinação e Assimilação, Saúde em seis níveis, mutações por cartas, conflitos por objetivos e refúgio.
// Os textos das regras são resumos com palavras nossas; as regras completas estão no livro. As contas ficam em rules.js.
import * as A from './rules.js';
import { face } from './simbolos.js';
import { installRolagem } from './rolagem.js';
import { installCartas } from './cartas.js';
import { installFicha } from './ficha.js';
import { installConflito } from './conflito.js';
import { installRefugio } from './refugio.js';
import { installMestre } from './mestre.js';
import { installMesaAssim } from './mesa.js';

export function installAssim(T) {
  const { h, api, S, ic, btn } = T;
  const hooks = { id: 'assim', dfName: 'Dificuldade', df0: 1, face };
  const gm = () => T.isGm();

  // ------------------------------------------------------------ token
  // nas barras do mapa: PV = pontos de Saúde; PM = pontos de Determinação
  hooks.info = (t, base) => {
    if (t.cid) {
      const c = T.charById(t.cid);
      if (!c) return { ...base, name: '(sem ficha)', color: '#666', conds: [], pv: 0, pvMax: 1, pm: 0, pmMax: 0, npc: true, at: {}, down: false, desl: 6, rd: 0 };
      const d = c.d;
      return { ...base, side: t.side || 'a', name: d.name || T.userName(c.uid), color: api.user(c.uid)?.color || '#5b7bf0', conds: d.conds, pv: d.sp, pvMax: A.hpMax(T.D, d), pm: d.dp, pmMax: A.detOf(d), npc: false, char: c, at: {}, rd: 0, down: A.hpLevel(T.D, d) <= 1, desl: 6 };
    }
    const n = t.npc || {};
    const cf = T.state().ascf, am = n.am && cf?.am.find((a) => a.id === n.am);
    const need = am ? A.goalCost(am, cf.np) : 0;
    const pvMax = am ? need : n.pvMax || 1, pv = am ? Math.max(0, need - am.v) : n.pv ?? 0;
    return { ...base, name: n.n || 'Criatura', color: base.side === 'a' ? '#3c9d6b' : base.side === 'n' ? '#6b7280' : '#b8423f', conds: t.cond || [], pv, pvMax, pm: 0, pmMax: 0, npc: true, at: {}, rd: 0, down: pv <= 0, desl: 6, mon: n };
  };
  hooks.condList = () => A.CONDS;
  hooks.topBars = (c) => [['pv', 'Saúde', c.d.sp, T.D ? A.hpMax(T.D, c.d) : Math.max(1, c.d.sp)], ['pm', 'Det.', c.d.dp, Math.max(1, A.detOf(c.d))]];
  hooks.setVital = (inf, key, val) => {
    if (inf.char) {
      const d = T.charById(inf.char.id)?.d || inf.char.d;
      T.putChar(inf.char, key === 'pv' ? { ...d, sp: A.clamp(val, 0, A.hpMax(T.D, d)) } : { ...d, dp: d.pend ? d.dp : A.clamp(val, 0, A.detOf(d)) });
    } else if (key === 'pv') {
      const n = inf.tok.npc;
      const cf = T.state().ascf, i = n.am ? cf?.am.findIndex((a) => a.id === n.am) ?? -1 : -1;
      if (i >= 0) { const am = cf.am.map((a, j) => (j === i ? { ...a, v: A.clamp(A.goalCost(a, cf.np) - val, 0, 99) } : a)); T.putState({ ascf: { ...cf, am } }); } else T.putTok(inf.tok, { npc: { ...n, pv: A.clamp(val, 0, n.pvMax || 1) } });
    }
  };
  hooks.turnWarn = () => [];
  hooks.npcInit = () => 0;
  hooks.rollInit = () => {};

  installRolagem(T, hooks);
  installCartas(T, hooks);
  installFicha(T, hooks);
  installConflito(T, hooks);
  installRefugio(T, hooks);
  installMestre(T, hooks);
  installMesaAssim(T, hooks);
  const invRecs = hooks.onRecs; // o quadro de pistas abre sozinho a pista cujo teste alguém passou
  // inventário pelo "Mostrar na tela": o item entra na mochila no formato daqui
  hooks.U = { catalog: () => (T.D?.itens || []).map((i) => ({ n: i.n, x: '', e: i.e })), toItem: (i) => A.toItem(i.n, i.e ?? 2, [], i.x || '') };

  // ------------------------------------------------------------ painel da mesa
  hooks.renderDock = (dock) => {
    const actor = T.infos().find((i) => i.id === S.actor);
    const target = T.infos().find((i) => i.id === S.target);
    const c = actor?.char || (!actor && T.myChar()) || null;
    const col1 = h('div', 'rt-dk actor'), col2 = h('div', 'rt-dk acts as-dk2');
    let can = false;
    if (!actor && !c) col1.append(h('div', 'rt-empty', gm() ? 'Clique num token para agir com ele.' : T.noCharMsg('Crie o seu personagem na aba Ficha e peça para o Assimilador pôr você no mapa.')), ...(gm() ? [] : [btn('rt-btn primary', 'scroll', 'Abrir a ficha', () => T.go('ficha'))]));
    else {
      can = actor ? T.canCtl(actor.tok) : true;
      col1.append(h('div', 'rt-dk-h', h('b', null, actor?.name || c.d.name || 'Sem nome'), c ? h('span', 'muted', c.d.oc) : h('span', 'muted', actor.mon?.am ? 'ameaça do conflito' : 'criatura')));
      if (!can) col1.append(h('div', 'muted', 'Você não controla este token.'));
      else if (c) {
        col1.append(hooks.healthBox(c, true, true), hooks.tugBox(c, true));
        if (c.d.pend) col1.append(btn('rt-btn primary sm', 'dices', c.d.pend.st === 'teste' ? 'Fazer o Teste de Assimilação' : 'Escolher as mutações', () => { S.cid = c.id; T.go('ficha'); }));
        if (!actor && !T.isGuest()) col1.append(btn('rt-btn primary sm', 'plus', 'Pôr meu personagem no mapa', () => T.placeChar(c)));
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Teste'), c.d.name && gm() ? h('span', 'muted', c.d.name) : null), hooks.atacar(c, target), hooks.builder(c, actor || null, () => T.renderDock()));
        col1.append(hooks.maos(c));
      } else {
        col1.append(T.vital(actor.mon?.am ? 'Falta' : 'Resistência', 'pv', actor.pv, actor.pvMax, (v) => hooks.setVital(actor, 'pv', v)));
        if (gm()) {
          const f = (S.asG ||= { d: [0, 2, 0], n: '', xp: 1, ev: [], idea: '', orc: '' });
          col2.append(h('div', 'rt-dk-h', h('b', null, 'Causar dano'), target ? h('span', 'rt-tgt', ic('target'), target.name) : h('span', 'muted', 'botão direito num token para mirar')),
            h('div', 'rt-row', [6, 10, 12].map((s, i) => h('label', 'rt-f inline', h('span', null, 'd' + s), T.stepper(f.d[i], (v) => { f.d[i] = A.clamp(v, 0, 20); T.renderDock(); }))), btn('rt-btn primary', 'dices', 'Rolar', () => hooks.damage(...f.d, target))),
            h('p', 'muted', T.state().ascf ? 'As ativações desta ameaça ficam na aba Conflito.' : 'Abra um conflito para dar ativações e objetivos a ela.'));
        }
      }
      if (can) {
        const src = actor || { char: c, conds: c.d.conds };
        const conds = actor ? actor.conds : c.d.conds;
        const pop = h('div', 'rt-pop as-condp', A.CONDS.map((x) => h('label', { class: 'rt-check', title: x.x }, h('input', { type: 'checkbox', checked: conds.includes(x.id), onchange: (e) => T.setConds(src.char ? { char: T.charById(src.char.id) } : src, e.target.checked ? [...new Set([...conds, x.id])] : conds.filter((y) => y !== x.id)) }), x.n)));
        pop.hidden = !S.ascond;
        col1.append(h('button', { class: 'rt-chip', 'aria-expanded': String(!!S.ascond), onclick: () => { S.ascond = !S.ascond; pop.hidden = !S.ascond; } }, ic('flame'), conds.map((id) => A.CONDS.find((x) => x.id === id)?.n).filter(Boolean).join(', ') || 'Condições'), pop);
      }
      if (gm() && actor && !actor.char) col1.append(h('div', 'rt-row', T.visBtn(actor),
        h('select', { class: 'rt-sel', 'aria-label': 'Tamanho no mapa', title: 'Tamanho no mapa', onchange: (e) => T.putTok(actor.tok, { sz: A.int(e.target.value) || 1 }) }, [1, 2, 3, 4].map((v) => h('option', { value: v, selected: actor.sz === v }, `${v}x${v}`))),
        h('select', { class: 'rt-sel', 'aria-label': 'Lado', onchange: (e) => T.putTok(actor.tok, { side: e.target.value }) }, [['e', 'Inimigo'], ['a', 'Aliado'], ['n', 'Neutro']].map(([v, l]) => h('option', { value: v, selected: actor.side === v }, l))),
        btn('rt-chip', 'image', 'Imagem', () => T.pickImage((id) => T.putTok(api.get(actor.id), { img: id }))), btn('rt-chip danger', 'x', 'Tirar', () => api.put({ k: 'rpgk', id: actor.id, del: true }))));
      else if (can && actor?.char) col1.append(h('div', 'rt-row', btn('rt-chip danger', 'x', 'Tirar do mapa', () => T.unplaceTok(actor.tok))));
    }
    dock.replaceChildren(col1, col2);
    dock.classList.add('as-dock');
  };
  let topSig = '';
  hooks.onRecs = (kinds) => {
    invRecs?.(kinds);
    if (kinds.has('rpgs')) { // o conflito abriu, fechou ou mudou de rodada: a aba aparece (ou some) na hora
      const sig = `${S.cp}|${T.state().ascf?.id || ''}|${T.state().ascf?.rd || ''}`;
      if (sig !== topSig) { topSig = sig; T.renderTop(); if (S.tab === 'desafio' && !hooks.desafioVisible()) T.go('mesa'); }
    }
    if (kinds.has('rpgr')) { hooks.sweep(); hooks.refreshSlot(); }
  };
  return hooks;
}
